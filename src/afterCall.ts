// After the caller hangs up: write feedback, save the call, and log what it cost.
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config, PRICES, TWILIO_PER_MIN } from "./config.js";
import { writeFeedback, type Usage } from "./llm.js";
import type { CallRecord } from "./session.js";
import type { Scene } from "./scenes.js";

function llmCost(model: string, u: Usage) {
  const p = PRICES[model];
  if (!p) return 0;
  return (u.input * p[0] + u.cacheRead * p[1] + u.cacheWrite * p[2] + u.output * p[3]) / 1e6;
}

function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}

export async function afterCall(record: CallRecord, scene: Scene) {
  const minutes = (Date.parse(record.endedAt!) - Date.parse(record.startedAt)) / 60_000;
  const callerTurns = record.turns.filter((t) => t.role === "caller").length;

  let feedback = null;
  let feedbackUsage: Usage = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
  if (callerTurns >= (scene.mode === "demo" ? 1 : 2)) {
    const transcript = record.turns
      .filter((t) => t.role !== "system")
      .map((t) => `${t.role === "caller" ? "CALLER" : t.role === "coach" ? "COACH" : "CHARACTER"}: ${t.text}`)
      .join("\n");
    try {
      const demo = scene.mode === "demo" || !!scene.proScene;
      const lines = [
        demo
          ? `You are the coach on Rehearsal Line, where people learn to speak well in calls that matter. The learner just listened to a demonstration: the AI played ${scene.character} in the scene "${scene.title}", and the learner (CALLER) played the other side and could ask questions.`
          : `You are the coach on Rehearsal Line, a phone line where people who are not confident speakers, or who speak the language as a second language, rehearse important calls. The caller just practised "${scene.title}" with ${scene.character}.`,
        "The transcript comes from speech recognition, so ignore small transcription errors. Lines ending in \" —\" were cut off.",
        `<transcript>\n${transcript}\n</transcript>`,
        scene.playbook && `How a skilled person handles this kind of call:\n<playbook>\n${scene.playbook}\n</playbook>`,
        demo
          ? `Write short, specific notes in ${scene.feedbackLanguage} that help the learner copy what the professional did. said_well: the professional's best line, quoted, and why it worked. say_differently: one moment where the learner (CALLER) could have asked or answered better, with a better version; if they barely spoke, a question they could ask next time. phrases: three lines from the professional worth reusing. thinking: how the professional organised what they said. heart: how the professional looked after the other person. Quote actual lines.`
          : `Write short, kind, specific feedback in ${scene.feedbackLanguage} about the caller's words only. Words matter, but thinking and heart matter more: judge how they organised what they said (compared with the playbook, if any) and how they listened and treated the other person. Quote their actual lines. It will be read on a phone, so keep every field brief.`,
      ];
      const out = await writeFeedback(lines.filter(Boolean).join("\n\n"));
      feedback = out.feedback;
      feedbackUsage = out.usage;
    } catch (err) {
      console.error("[feedback] failed:", err);
    }
  }

  const cost = {
    twilio: +(minutes * (TWILIO_PER_MIN.conversationRelay + TWILIO_PER_MIN.inboundLocal)).toFixed(4),
    liveModel: +llmCost(config.liveModel, record.usage).toFixed(4),
    feedbackModel: +llmCost(config.feedbackModel, feedbackUsage).toFixed(4),
  };
  const total = +(cost.twilio + cost.liveModel + cost.feedbackModel).toFixed(4);

  mkdirSync(join(config.dataDir, "calls"), { recursive: true });
  writeFileSync(
    join(config.dataDir, "calls", `${record.callSid}.json`),
    JSON.stringify({ ...record, minutes: +minutes.toFixed(2), feedback, cost, total }, null, 2),
  );
  appendFileSync(
    join(config.dataDir, "usage.jsonl"),
    JSON.stringify({
      at: record.endedAt, callSid: record.callSid, scene: record.scene, minutes: +minutes.toFixed(2),
      callerTurns, coach: record.coachCount,
      firstWordMs: median(record.firstWordMs), liveModel: config.liveModel, liveUsage: record.usage,
      feedbackModel: config.feedbackModel, feedbackUsage, cost, totalUsdEstimate: total,
    }) + "\n",
  );
  console.log(`[call] ${record.callSid} ${record.scene} ${minutes.toFixed(1)} min, est. $${total}`);
  if (feedback) console.log("[feedback]", JSON.stringify(feedback, null, 2));
  return { feedback, cost, total };
}
