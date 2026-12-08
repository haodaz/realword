// Re-write feedback (with scores) for saved practices that don't have scores yet.
//   npx tsx scripts/rescore.ts            # each one is a paid model call (about 1-2 cents)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "../src/config.js";
import { writeFeedback } from "../src/llm.js";
import { loadScenes } from "../src/scenes.js";

const scenes = loadScenes();
const dir = join(config.dataDir, "calls");
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const file = join(dir, f);
  const r = JSON.parse(readFileSync(file, "utf8"));
  if (r.feedback?.scores) continue;
  const turns = (r.turns || []).filter((t: any) => t.role !== "system");
  const demo = r.mode === "demo" || !!scenes.get(r.scene)?.proScene;
  if (turns.filter((t: any) => t.role === "caller").length < (demo ? 1 : 2)) continue;
  const scene = scenes.get(r.scene);
  const transcript = turns.map((t: any) => `${t.role === "caller" ? "CALLER" : t.role === "coach" ? "COACH" : "CHARACTER"}: ${t.text}`).join("\n");
  const lang = r.feedback?.summary && /[一-鿿]/.test(r.feedback.summary) ? "Chinese (Simplified)" : scene?.feedbackLanguage || "English";
  const prompt = [
    demo
      ? `You are the coach on Rehearsal Line. The learner listened to a demonstration of "${r.title}"; the AI played the professional and the learner (CALLER) played the other side.`
      : `You are the coach on Rehearsal Line. The caller practised "${r.title}" with ${scene?.character ?? "a character"}.`,
    "The transcript comes from speech recognition; ignore small errors. Lines ending in \" —\" were cut off.",
    `<transcript>\n${transcript}\n</transcript>`,
    scene?.playbook && `How a skilled person handles this call:\n<playbook>\n${scene.playbook}\n</playbook>`,
    demo
      ? `Write short notes in ${lang} on what the professional did well, and score the professional.`
      : `Write short, kind, specific feedback in ${lang} about the caller's words, thinking and heart, and score the caller honestly.`,
  ].filter(Boolean).join("\n\n");
  const out = await writeFeedback(prompt);
  if (!out.feedback) { console.log("skip (no feedback)", f); continue; }
  r.feedback = out.feedback;
  writeFileSync(file, JSON.stringify(r, null, 2));
  console.log(`${f}: ${out.feedback.scores.overall}`, r.title);
}
