// Materials people give the AI: PDF, Word, text and images. Files are kept on
// this server (data/uploads); the chat only carries a small marker
// [[attachment:<id>|<name>]], which is expanded into the real content each time
// the planner is called, so the browser never stores big files.
import Anthropic from "@anthropic-ai/sdk";
import mammoth from "mammoth";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "./config.js";

const dir = () => join(config.dataDir, "uploads");
const MAX_BYTES = 10 * 1024 * 1024;
const MARKER = /^\[\[attachment:([0-9a-f]{16})\|([^\]]*)\]\]$/;

type Kind = "pdf" | "text" | "image";
interface Meta { id: string; name: string; kind: Kind; mediaType: string; size: number; createdAt: string }

function kindOf(name: string, type: string): { kind: Kind; mediaType: string } | null {
  const ext = name.toLowerCase().split(".").pop() || "";
  if (type === "application/pdf" || ext === "pdf") return { kind: "pdf", mediaType: "application/pdf" };
  if (ext === "docx") return { kind: "text", mediaType: "text/plain" };
  if (["txt", "md", "csv"].includes(ext) || type.startsWith("text/")) return { kind: "text", mediaType: "text/plain" };
  if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext) || type.startsWith("image/")) {
    const mediaType = type.startsWith("image/") ? type : `image/${ext === "jpg" ? "jpeg" : ext}`;
    return { kind: "image", mediaType };
  }
  return null;
}

/** Save an upload (base64). Word files are turned into plain text right away. */
export async function saveUpload(name: string, type: string, base64: string): Promise<Meta> {
  const data = Buffer.from(base64, "base64");
  if (data.length > MAX_BYTES) throw new Error("File is larger than 10 MB.");
  const k = kindOf(name, type);
  if (!k) throw new Error("Supported: PDF, Word (.docx), text (.txt, .md, .csv), images.");
  mkdirSync(dir(), { recursive: true });
  const id = randomBytes(8).toString("hex");
  let body: Buffer = data;
  if (name.toLowerCase().endsWith(".docx")) body = Buffer.from((await mammoth.extractRawText({ buffer: data })).value, "utf8");
  writeFileSync(join(dir(), `${id}.bin`), body);
  const meta: Meta = { id, name: name.slice(0, 120), kind: k.kind, mediaType: k.mediaType, size: data.length, createdAt: new Date().toISOString() };
  writeFileSync(join(dir(), `${id}.json`), JSON.stringify(meta));
  return meta;
}

export const attachmentMarker = (id: string, name: string) => `[[attachment:${id}|${name.replace(/[\]|]/g, " ")}]]`;

function blockFor(id: string, name: string): Anthropic.ContentBlockParam {
  const metaFile = join(dir(), `${id}.json`);
  if (!existsSync(metaFile)) return { type: "text", text: `(attachment "${name}" is no longer available)` };
  const meta = JSON.parse(readFileSync(metaFile, "utf8")) as Meta;
  const bin = readFileSync(join(dir(), `${id}.bin`));
  if (meta.kind === "pdf") return { type: "document", title: meta.name, source: { type: "base64", media_type: "application/pdf", data: bin.toString("base64") } };
  if (meta.kind === "image") return { type: "image", source: { type: "base64", media_type: meta.mediaType as "image/png", data: bin.toString("base64") } };
  return { type: "document", title: meta.name, source: { type: "text", media_type: "text/plain", data: bin.toString("utf8") } };
}

/** Replace attachment markers in the chat with the files' real content. */
export function expandAttachments(messages: Anthropic.MessageParam[]): Anthropic.MessageParam[] {
  return messages.map((m) => {
    if (m.role !== "user" || !Array.isArray(m.content)) return m;
    return {
      ...m,
      content: m.content.map((b) => {
        const hit = b.type === "text" ? b.text.match(MARKER) : null;
        return hit ? blockFor(hit[1], hit[2]) : b;
      }),
    };
  });
}
