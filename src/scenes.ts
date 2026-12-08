// Scenes are plain Markdown files in /scenes. Adding a practice scene means
// adding one file: a short header (between --- lines) and the character brief.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export interface Scene {
  id: string;
  /** Shelf the scene sits on in the picker, e.g. "Interviews". */
  group: string;
  title: string;
  /** One line for the scene card. */
  blurb: string;
  /** Chinese title and blurb for the Chinese interface (optional). */
  title_zh?: string;
  blurb_zh?: string;
  /** What the planner should find out before this practice (comma-separated). */
  setup: string;
  /** Who the caller talks to, e.g. "Dana Brooks, hiring manager". */
  character: string;
  /** BCP-47 code for speech recognition and the voice, e.g. en-US, es-ES. */
  language: string;
  /** First line the character says when the call connects. */
  greeting: string;
  /** Optional ConversationRelay TTS voice for this scene. */
  voice?: string;
  ttsProvider?: string;
  /** TTS language when it differs from the call language (e.g. cmn-CN for Google Mandarin voices). */
  ttsLanguage?: string;
  /** Words speech recognition should expect (names, jargon), comma-separated. */
  hints?: string;
  /** Language the after-call feedback is written in. */
  feedbackLanguage: string;
  /** The character brief: who they are, what they want, how they talk. */
  brief: string;
  /** "Listen to a demo" mode: who the AI plays (the skilled professional), how they open, and how. */
  demoRole?: string;
  demoGreeting?: string;
  demo?: string;
  /** How a skilled person thinks about this call: framework, moves, phrases. Shown to the caller too. */
  playbook?: string;
  /** The AI is always the skilled professional here (e.g. a consultant demo); feedback studies the AI. */
  proScene?: boolean;
  /** For proScene: who the AI plays when the caller practises being the professional. */
  customerRole?: string;
  customerGreeting?: string;
  customer?: string;
  /** Set on a running practice: "demo" when the AI is the skilled speaker. */
  mode?: "you" | "demo";
}

const SCENES_DIR = new URL("../scenes/", import.meta.url).pathname;

export function parseScene(text: string, fileName: string): Scene {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${fileName}: missing --- header ---`);
  const header: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) header[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const key of ["id", "title", "character", "greeting"]) {
    if (!header[key]) throw new Error(`${fileName}: header needs "${key}"`);
  }
  return {
    id: header.id,
    group: header.group || "Other",
    title: header.title,
    blurb: header.blurb || "",
    title_zh: header.title_zh || undefined,
    blurb_zh: header.blurb_zh || undefined,
    setup: header.setup || "",
    character: header.character,
    language: header.language || "en-US",
    greeting: header.greeting,
    voice: header.voice || undefined,
    ttsProvider: header.ttsProvider || undefined,
    ttsLanguage: header.ttsLanguage || undefined,
    hints: header.hints || undefined,
    feedbackLanguage: header.feedbackLanguage || "English",
    ...sections(match[2]),
    demoRole: header.demoRole || undefined,
    proScene: /^(yes|true)$/i.test(header.proScene || ""),
    customerRole: header.customerRole || undefined,
    customerGreeting: header.customerGreeting || undefined,
    demoGreeting: header.demoGreeting || undefined,
  };
}

/** Body = brief, then optional "## Demo" and "## Playbook" sections. */
function sections(body: string) {
  const parts = body.split(/^## (Demo|Playbook|Customer)\s*$/m);
  const out: { brief: string; demo?: string; playbook?: string; customer?: string } = { brief: parts[0].trim() };
  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i].toLowerCase() as "demo" | "playbook" | "customer";
    out[key] = parts[i + 1].trim();
  }
  return out;
}

export function loadScenes(dir = SCENES_DIR): Map<string, Scene> {
  const scenes = new Map<string, Scene>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
    const scene = parseScene(readFileSync(join(dir, file), "utf8"), file);
    scenes.set(scene.id, scene);
  }
  return scenes;
}
