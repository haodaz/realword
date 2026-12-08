// Draw the app's artwork with Gemini, all in one soft-clay (claymation) style:
// - a portrait per character, plus a "talking" and a "blinking" frame for the video call
// - a cover per scene (a little clay diorama)
// - decorations: home hero, empty chat, feature tiles, end-of-call celebration
//   npx tsx scripts/draw.ts --list            # image models available to your key (free)
//   npx tsx scripts/draw.ts                   # draw everything that's missing
//   npx tsx scripts/draw.ts interview hero    # (re)draw only these names
// Needs GEMINI_API_KEY in .env.local. Each image is a paid API call (a few cents).
import { config as loadEnv } from "dotenv";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { cutout } from "./cutout.js";

loadEnv({ path: new URL("../.env.local", import.meta.url).pathname, quiet: true });
const KEY = process.env.GEMINI_API_KEY;
const OUT = new URL("../public/img/", import.meta.url).pathname;
// White-background originals, kept for editing (talk/blink frames are edits of these).
const RAW = new URL("../art-raw/", import.meta.url).pathname;
const BASE = "https://generativelanguage.googleapis.com/v1beta";
if (!KEY) { console.error("Set GEMINI_API_KEY in .env.local first."); process.exit(1); }

const WHITE = "Isolated on a pure flat white (#FFFFFF) background: no walls, no floor, no table surface, no scenery, no cast shadow on the ground, nothing else in the frame, generous empty margin around the subject so it can be cut out.";
const CLAY = "Handmade soft polymer-clay / plasticine claymation style, like a stop-motion film: chunky rounded forms, subtle fingerprint and tool texture, matte surfaces, soft warm studio lighting with gentle shadows, slight depth of field, cute stylized proportions, bright but soft harmonious colors. No text, no letters, no numbers, no logos, no watermark.";

const CAST: Record<string, { bg: string; who: string }> = {
  interview: { bg: "soft periwinkle blue", who: "Dana, a friendly hiring manager in her mid thirties, short dark bob, teal blazer over a white t-shirt, tiny headset microphone" },
  "school-interview": { bg: "soft periwinkle blue", who: "Helen, a warm admissions professor in her fifties, Latina, silver-streaked hair in a bun, round glasses, mustard cardigan" },
  "language-cafe": { bg: "soft mint green", who: "a cheerful young café host in their twenties, striped shirt with a little apron, a pencil behind the ear" },
  // Language variants of a scene's character: "<scene>--<lang>" (used when the practice is in that language).
  "language-cafe--ja": { bg: "soft mint green", who: "Yui, a cheerful young café host at a small café in Tokyo, Japanese, neat short bob with bangs, crisp white shirt with a dark navy apron, a small blank name badge, a warm welcoming smile" },
  // Round 3: new scenes
  "pm-standup": { bg: "", who: "Lin Hao, a friendly young Chinese backend engineer in his late twenties, short black hair, round glasses, navy hoodie with a lanyard badge" },
  "consultant-demo": { bg: "", who: "Grace Lin, a warm senior education consultant in her late thirties, Chinese, shoulder-length dark hair, cream blouse with a navy blazer, small pearl earrings, reassuring smile" },
  "parent-chat": { bg: "", who: "Emily, a friendly mom in her late thirties, light brown hair in a messy bun, striped sweater, a tote bag strap on her shoulder" },
  "vent-friend": { bg: "", who: "Jamie, a warm close friend in their early thirties, wavy chestnut hair, cozy oversized cardigan, kind attentive expression" },
  "lab-meeting": { bg: "", who: "Professor Chen, a research supervisor in her fifties, Chinese, short grey bob, thin-rimmed glasses, dark green blazer, thoughtful look" },
  "proposal-defense": { bg: "", who: "Dr. Rivera, a thesis committee member in his sixties, Latino, white beard, tweed jacket, curious kind eyes" },
  "conference-qa": { bg: "", who: "a conference session chair in her forties, Nigerian, short natural hair, bright patterned blouse, a conference lanyard, warm welcoming smile" },
  "pro-pm-standup": { bg: "", who: "Zhou Ting, an experienced product manager in her thirties, Chinese, sleek ponytail, crisp white shirt, calm confident look" },
  "pro-lab-meeting": { bg: "", who: "Ana, a senior PhD student in her late twenties, Brazilian, curly dark hair tied up, denim shirt, focused friendly look" },
  "pro-proposal-defense": { bg: "", who: "Kai, a doctoral student in his late twenties, Hawaiian-Japanese, short black hair, neat button-up shirt, confident calm smile" },
  "pro-conference-qa": { bg: "", who: "Dr. Mei Tan, an experienced researcher in her forties, Singaporean Chinese, chin-length black hair, smart grey blazer, poised friendly look" },
  // "Hear a pro first": the skilled professional the AI plays in demo mode ("pro-<scene>").
  "pro-interview": { bg: "", who: "Sam, a well-prepared job candidate in their mid twenties, Latino, neat short hair, crisp light shirt, confident warm smile" },
  "pro-dev-standup": { bg: "", who: "Kenji, a senior backend engineer in his thirties, Japanese, short tousled hair, navy beanie, olive overshirt, calm focused look" },
  "pro-nurse-handoff": { bg: "", who: "Grace, an experienced charge nurse in her fifties, Filipino, short dark hair with a few greys, teal scrubs, a badge reel, reassuring smile" },
  "pro-negotiation": { bg: "", who: "Sofia, a procurement lead in her forties, Italian, dark wavy shoulder-length hair, charcoal blazer, calm confident look" },
  "pro-founder-pitch": { bg: "", who: "Leo, a startup founder in his thirties, Black, short twists, plain white t-shirt under a navy blazer, energetic smile" },
  "pro-sales-discovery": { bg: "", who: "Omar, an account executive in his thirties, Middle Eastern, short neat beard, crisp light-blue shirt, attentive friendly expression" },
  "pro-support-escalation": { bg: "", who: "Tasha, a senior customer support specialist in her thirties, Black, curly hair in a puff, headset, soft warm expression" },
  "pro-pm-update": { bg: "", who: "Aisha, a product manager in her thirties, wearing a dusty-rose hijab, mustard sweater, steady confident look" },
  "pro-data-findings": { bg: "", who: "Ben, a senior data analyst in his thirties, white, rectangular glasses, brown cardigan, friendly thoughtful look" },
  "pro-teacher-parent": { bg: "", who: "Laura, an elementary school teacher in her forties, light brown hair in a loose braid, green cardigan, school lanyard, kind smile" },
  "pro-manager-feedback": { bg: "", who: "Elena, an experienced team lead in her forties, Eastern European, short silver-blonde pixie cut, black turtleneck, warm direct look" },
  "pro-design-review": { bg: "", who: "Mina, a senior product designer in her thirties, Korean, black bob with blunt bangs, bold round earrings, lilac sweater" },
  "pro-real-estate-offer": { bg: "", who: "Ray, a real-estate agent in his fifties, South Asian, salt-and-pepper hair, tan blazer over an open-collar shirt, reassuring smile" },
  "pro-restaurant-supplier": { bg: "", who: "Antoine, a restaurant manager in his forties, French, slicked-back dark hair, white shirt with rolled sleeves and a dark bistro apron, composed look" },
  // Work talk
  "dev-standup": { bg: "", who: "Priya, an engineering manager in her thirties, South Asian, black hair in a loose bun, round glasses, cozy grey hoodie" },
  "nurse-handoff": { bg: "", who: "Marcus, a night-shift nurse in his thirties, Black, short hair, navy scrubs, a stethoscope around the neck, calm kind face" },
  negotiation: { bg: "", who: "Diego, a supplier account manager in his forties, Latino, neat beard, light blue polo shirt, friendly confident smile" },
  "founder-pitch": { bg: "", who: "Rachel, a venture capital partner in her forties, Korean American, sleek low ponytail, cream blazer, sharp but friendly look" },
  "sales-discovery": { bg: "", who: "Hannah, an operations director at a logistics company in her forties, short auburn hair, hi-vis vest over a knit sweater, busy but polite" },
  "support-escalation": { bg: "", who: "Linda, a frustrated customer in her fifties, short grey-blonde hair, cardigan, eyebrows slightly raised in annoyance but not mean" },
  "pm-update": { bg: "", who: "Michael, a VP of product in his fifties, short silver hair, navy quarter-zip sweater, direct no-nonsense look" },
  "data-findings": { bg: "", who: "Carla, a marketing manager in her thirties, Latina, big curly hair, colorful scarf, curious expression" },
  "teacher-parent": { bg: "", who: "David, a father in his late thirties, Chinese, short black hair, button-up work shirt, a slightly worried but kind face" },
  "manager-feedback": { bg: "", who: "Jordan, a talented young team member in their twenties, androgynous look, short dyed teal hair, headphones around the neck, oversized sweatshirt" },
  "design-review": { bg: "", who: "Tom, a product manager in his thirties, ginger beard, flannel shirt, a pen tucked behind the ear, skeptical half smile" },
  "real-estate-offer": { bg: "", who: "Grace, a first-time home buyer in her thirties, Chinese American, long hair in a low ponytail, holding a phone close, hopeful and a little nervous" },
  "restaurant-supplier": { bg: "", who: "Rosa, a produce supplier dispatcher in her forties, Latina, hair tied back with a bandana, headset, clipboard in hand" },
  "small-talk": { bg: "soft butter yellow", who: "Sam, an easygoing new neighbour in their late twenties, curly hair, cozy orange hoodie" },
  "first-date": { bg: "soft blush pink", who: "Alex, a young adult in their late twenties, shy friendly smile, light denim jacket, gender-neutral look" },
  "tough-call": { bg: "soft blush pink", who: "Morgan, a busy landlord in their late forties, rolled-up shirt sleeves, reading glasses pushed up on the head, a fair but slightly skeptical look" },
};
const PORTRAIT = (c: { bg: string; who: string }) =>
  `${CLAY} A head-and-shoulders clay figure bust, centered, facing the viewer and looking at the camera, relaxed friendly expression with the mouth gently closed and eyes open, the bust ending in a soft rounded base. The character: ${c.who}. ${WHITE} Square image.`;

const COVERS: Record<string, string> = {
  "pm-standup": "a small kanban board with colorful sticky notes in three columns (blank), a desk calendar page and a coffee mug",
  "consultant-demo": "a graduation cap resting on a small stack of brochures, a phone and a tiny potted plant",
  "parent-chat": "a small child's backpack, a soccer ball, a few crayons and a little piano keyboard",
  "vent-friend": "two warm mugs of tea, a cozy knitted blanket folded beside them and a small heart",
  "lab-meeting": "a laptop showing a simple line chart (no numbers), a petri dish, a lab notebook and a pencil",
  "proposal-defense": "a small podium with a blank presentation screen behind it, a stack of papers and a timer",
  "conference-qa": "a microphone on a stand, a conference name badge on a lanyard and a few tiny chairs in a row",
  "dev-standup": "an open laptop with simple code-bracket shapes on the screen (no letters), a yellow rubber duck, a few sticky notes and a coffee mug",
  "nurse-handoff": "a blank medical clipboard, a stethoscope, a small IV bag and a pair of reading glasses",
  negotiation: "a small stack of cardboard boxes, a chunky calculator and a little balance scale",
  "founder-pitch": "a small rocket taking off, a rising bar chart with three bars (no numbers) and a microphone",
  "sales-discovery": "a magnifying glass, a headset and a notepad with a question-mark shape",
  "support-escalation": "a headset, a cup of tea and a small storm cloud turning into a smiling sun",
  "pm-update": "a desk calendar page with one day circled (no numbers), an alarm clock and a small flag on a hill",
  "data-findings": "a bar chart, a pie chart and a glowing light bulb",
  "teacher-parent": "a red apple, a box of crayons, a small school notebook and a phone",
  "manager-feedback": "two speech bubbles side by side (blank), a small sprout growing in a pot and a little heart",
  "design-review": "color swatch cards fanned out, a pencil, sticky notes and a phone with a blank screen",
  "real-estate-offer": "a little house, a set of house keys on a ring and a chunky calculator",
  "restaurant-supplier": "a wooden crate of red tomatoes, a bunch of basil and a small delivery van",
  interview: "an open clay laptop with a smiling face on the screen, a coffee mug, a notepad with a pen and a small potted plant",
  "school-interview": "a stack of books with a graduation cap on top, a rolled diploma with a ribbon and a small globe",
  "language-cafe": "a cup of coffee, a croissant on a small plate, a little menu board and a vintage phone",
  "small-talk": "a cardboard moving box with a potted plant on top, a house key on a ring and a small striped rug (plain, no words)",
  "first-date": "two clay coffee cups, a small heart-shaped cookie and a single flower in a tiny vase",
  "tough-call": "a small radiator with a wrench leaning on it, a phone, and a little cloud with rain drops above",
};
const COVER = (what: string) => `${CLAY} A small cute group of clay objects, seen from a slight high angle, centered: ${what}. ${WHITE} Wide image.`;

const DECOR: Record<string, { prompt: string; ratio: string }> = {
  hero: { ratio: "1:1", prompt: `${CLAY} A cheerful young clay figure holding a smartphone up in front of them as if on a video call, confident smile, colorful clay speech bubbles (blank, no text) floating around in coral, yellow and periwinkle. ${WHITE} Square image.` },
  empty: { ratio: "1:1", prompt: `${CLAY} A cute clay smartphone character with a friendly face, little arms waving, two blank clay speech bubbles above it. ${WHITE} Square image.` },
  celebrate: { ratio: "1:1", prompt: `${CLAY} A small clay trophy with a smiling face, surrounded by clay confetti and little stars in coral, yellow, mint and periwinkle. ${WHITE} Square image.` },
  "feature-ai": { ratio: "1:1", prompt: `${CLAY} A cute clay chat bubble character with a friendly face and a tiny magic sparkle. ${WHITE} Square image.` },
  "feature-scenes": { ratio: "1:1", prompt: `${CLAY} A cute arrangement of four tiny clay cards in different pastel colors fanned out like a hand of playing cards, blank faces. ${WHITE} Square image.` },
  "feature-phone": { ratio: "1:1", prompt: `${CLAY} A cute retro clay telephone with a curly cord and a friendly face. ${WHITE} Square image.` },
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
  const flash = models.filter((m) => /flash.*image/i.test(m) && !/lite|preview/i.test(m)).sort().reverse();
  const pick = flash[0] || models[0];
  if (!pick) throw new Error("No image model available for this key.");
  return pick;
}

async function draw(model: string, prompt: string, ratio = "1:1", base?: Buffer): Promise<Buffer> {
  const parts: any[] = [];
  if (base) parts.push({ inline_data: { mime_type: "image/png", data: base.toString("base64") } });
  parts.push({ text: prompt });
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(`${BASE}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": KEY! },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio } } }),
    });
    const data: any = await res.json();
    const img = data.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData || p.inline_data);
    if (res.ok && img) return Buffer.from((img.inlineData || img.inline_data).data, "base64");
    console.warn(`  attempt ${attempt} failed: ${data.error?.message || data.candidates?.[0]?.finishReason || res.status}`);
  }
  throw new Error("image generation failed");
}

async function save(name: string, png: Buffer, max = 720) {
  const raw = `${RAW}${name}.png`;
  writeFileSync(raw, png);
  try { execFileSync("sips", ["-Z", String(max), raw], { stdio: "ignore" }); } catch {} // keep files small (macOS)
  const file = `${OUT}${name}.png`;
  copyFileSync(raw, file);
  await cutout(file); // transparent background for the app
  const { default: sharp } = await import("sharp");
  await sharp(file).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 84, alphaQuality: 90 }).toFile(file.replace(/\.png$/, ".webp"));
  unlinkSync(file); // the app uses the small .webp
  console.log(`  saved img/${name}.png`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(RAW, { recursive: true });
  if (process.argv.includes("--list")) { console.log((await listModels()).join("\n")); return; }
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const want = (name: string) => (only.length ? only.some((o) => name === o || name.startsWith(`${o}-`) && !CAST[name]) : !existsSync(`${OUT}${name}.webp`));
  const model = await pickModel();
  console.log(`model: ${model}`);
  let count = 0;
  const keep = "Keep everything else exactly the same: same clay character, same pose, framing, colors, clothing, background, lighting, texture and style. Change only";
  for (const [id, c] of Object.entries(CAST)) {
    if (want(id)) { console.log(`${id}: portrait`); await save(id, await draw(model, PORTRAIT(c))); count++; }
    const base = existsSync(`${RAW}${id}.png`) ? readFileSync(`${RAW}${id}.png`) : null;
    if (!base) continue;
    if (want(`${id}-talk`)) { console.log(`${id}: talking frame`); await save(`${id}-talk`, await draw(model, `${keep} the mouth: open mid-word as if speaking, a natural relaxed open mouth.`, "1:1", base)); count++; }
    if (want(`${id}-blink`)) { console.log(`${id}: blink frame`); await save(`${id}-blink`, await draw(model, `${keep} the eyes: gently closed, mid-blink. Mouth closed as before.`, "1:1", base)); count++; }
  }
  for (const [id, what] of Object.entries(COVERS)) {
    const name = `cover-${id}`;
    if (want(name)) { console.log(name); await save(name, await draw(model, COVER(what), "4:3"), 900); count++; }
  }
  for (const [name, d] of Object.entries(DECOR)) {
    if (want(name)) { console.log(name); await save(name, await draw(model, d.prompt, d.ratio)); count++; }
  }
  console.log(`done: ${count} image(s) drawn`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
