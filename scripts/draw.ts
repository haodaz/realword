// Draw the app's illustrations with Gemini: one portrait per character (plus a
// "talking" and a "blinking" frame for the video call) and two decorations.
//   npx tsx scripts/draw.ts --list            # show available image models (free)
//   npx tsx scripts/draw.ts                   # draw everything that's missing
//   npx tsx scripts/draw.ts interview hero    # draw only these (overwrites)
// Needs GEMINI_API_KEY in .env.local. Each image is a paid API call (a few cents).
import { config as loadEnv } from "dotenv";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

loadEnv({ path: new URL("../.env.local", import.meta.url).pathname, quiet: true });
const KEY = process.env.GEMINI_API_KEY;
const OUT = new URL("../public/img/", import.meta.url).pathname;
const BASE = "https://generativelanguage.googleapis.com/v1beta";
if (!KEY) { console.error("Set GEMINI_API_KEY in .env.local first."); process.exit(1); }

const STYLE = "Friendly modern flat illustration in a playful, youthful app style: bold simple shapes, soft rounded forms, gentle shading, clean confident outlines, warm and inviting. Head-and-shoulders portrait, centered, facing the viewer, looking at the camera, plain solid background. No text, no letters, no logos, no watermark. Square image.";

const CAST: Record<string, { bg: string; who: string }> = {
  interview: { bg: "soft periwinkle blue (#dfe6ff)", who: "Dana, a friendly but professional hiring manager in her mid thirties, short dark hair, smart casual blazer over a t-shirt, small headset microphone" },
  "school-interview": { bg: "soft periwinkle blue (#dfe6ff)", who: "Helen, a warm admissions professor in her fifties, Latina, silver-streaked hair in a low bun, round glasses, cardigan" },
  "language-cafe": { bg: "soft mint green (#d9f5e8)", who: "a cheerful young café host in their twenties, apron over a striped shirt, holding a cordless phone near the ear, café vibe" },
  "small-talk": { bg: "soft warm yellow (#ffefc7)", who: "Sam, an easygoing new neighbour in their late twenties, curly hair, cozy hoodie, relaxed smile" },
  "first-date": { bg: "soft pink (#ffdcea)", who: "Alex, a young adult in their late twenties, friendly shy smile, casual denim jacket, gender-neutral look" },
  "tough-call": { bg: "soft pink (#ffdcea)", who: "Morgan, a busy landlord in their late forties, rolled-up shirt sleeves, reading glasses pushed up on the head, a slightly skeptical but fair expression" },
};
const DECOR: Record<string, string> = {
  hero: "A young person happily practising a phone call on a smartphone held in front of them like a video call, colorful speech bubbles with simple shapes (no text) floating around, a little sparkle of confidence. Warm coral, peach, pink and periwinkle palette. Friendly modern flat illustration, playful youthful app style, soft rounded shapes, plain soft peach background. No text, no letters, no logos. Square image.",
  empty: "A cute smartphone character with a friendly face and two small speech bubbles (no text) above it, waving. Friendly modern flat illustration, playful app style, coral and peach palette, plain very light cream background. No text, no letters, no logos. Square image.",
};

async function listModels() {
  const res = await fetch(`${BASE}/models?pageSize=200`, { headers: { "x-goog-api-key": KEY! } });
  const data: any = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
  return (data.models as any[]).filter((m) => /image/i.test(m.name) && m.supportedGenerationMethods?.includes("generateContent")).map((m) => m.name.replace("models/", ""));
}

async function pickModel() {
  if (process.env.GEMINI_IMAGE_MODEL) return process.env.GEMINI_IMAGE_MODEL;
  const models = await listModels();
  const pref = models.find((m) => /flash.*image/i.test(m) && !/preview/i.test(m)) || models.find((m) => /flash.*image/i.test(m)) || models[0];
  if (!pref) throw new Error("No image model available for this key.");
  return pref;
}

async function draw(model: string, prompt: string, base?: Buffer): Promise<Buffer> {
  const parts: any[] = [];
  if (base) parts.push({ inline_data: { mime_type: "image/png", data: base.toString("base64") } });
  parts.push({ text: prompt });
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(`${BASE}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": KEY! },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } } }),
    });
    const data: any = await res.json();
    const img = data.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData || p.inline_data);
    if (res.ok && img) return Buffer.from((img.inlineData || img.inline_data).data, "base64");
    console.warn(`  attempt ${attempt} failed: ${data.error?.message || data.candidates?.[0]?.finishReason || res.status}`);
  }
  throw new Error("image generation failed");
}

function save(name: string, png: Buffer) {
  const file = `${OUT}${name}.png`;
  writeFileSync(file, png);
  try { execFileSync("sips", ["-Z", "640", file], { stdio: "ignore" }); } catch {} // keep files small (macOS)
  console.log(`  saved img/${name}.png`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  if (process.argv.includes("--list")) { console.log((await listModels()).join("\n")); return; }
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const want = (name: string) => (only.length ? only.includes(name) : !existsSync(`${OUT}${name}.png`));
  const model = await pickModel();
  console.log(`model: ${model}`);
  let count = 0;
  for (const [id, c] of Object.entries(CAST)) {
    if (want(id)) {
      console.log(`${id}: portrait`);
      save(id, await draw(model, `${STYLE} Background: ${c.bg}. The character: ${c.who}. Relaxed, friendly expression with the mouth gently closed, eyes open.`));
      count++;
    }
    const base = existsSync(`${OUT}${id}.png`) ? readFileSync(`${OUT}${id}.png`) : null;
    if (!base) continue;
    const keep = "Keep everything else exactly the same: same character, same pose, framing, colors, clothing, background, lighting and style. Change only";
    if (want(`${id}-talk`) || (only.includes(id) && !only.includes(`${id}-talk`))) {
      console.log(`${id}: talking frame`);
      save(`${id}-talk`, await draw(model, `${keep} the mouth: open mid-word as if speaking, a natural relaxed open mouth.`, base));
      count++;
    }
    if (want(`${id}-blink`) || (only.includes(id) && !only.includes(`${id}-blink`))) {
      console.log(`${id}: blink frame`);
      save(`${id}-blink`, await draw(model, `${keep} the eyes: closed gently, mid-blink. Mouth closed as before.`, base));
      count++;
    }
  }
  for (const [name, prompt] of Object.entries(DECOR)) {
    if (want(name)) { console.log(`${name}`); save(name, await draw(model, prompt)); count++; }
  }
  console.log(`done: ${count} image(s) drawn`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
