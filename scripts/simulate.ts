// Pretend to be Twilio ConversationRelay, so a call can be rehearsed in the
// terminal for free (no phone, no Twilio minutes).
//   npm run simulate -- --scene interview
//   npm run simulate -- --plan <planId> --web     (browser channel; waits for feedback)
// Type what the caller says. "/cut" interrupts the character mid-reply.
// "/script a | b | c" plays several caller lines in a row. Ctrl+C hangs up.
import { createInterface } from "node:readline";
import WebSocket from "ws";

const args = process.argv.slice(2);
const arg = (name: string, dflt: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const scene = arg("scene", "interview");
const plan = arg("plan", "");
const web = args.includes("--web");
const url = arg("url", `ws://localhost:${process.env.PORT || 8080}/${web ? "practice" : "relay"}`);
const script = arg("script", "");

const ws = new WebSocket(url);
let speaking = "";
let replyDone: (() => void) | null = null;

ws.on("open", () => {
  ws.send(JSON.stringify({
    type: "setup", sessionId: "VX-sim", callSid: `CA-sim-${Date.now()}`, from: "+15550000000", to: "+15551111111",
    direction: "inbound", customParameters: plan ? { plan } : { scene },
  }));
  console.log(`(connected to ${url}, ${plan ? `plan ${plan}` : `scene ${scene}`})`);
  if (script) void runScript(script.split("|").map((s) => s.trim()).filter(Boolean));
  else interactive();
});

ws.on("message", (data) => {
  const msg = JSON.parse(String(data));
  if (msg.type === "text") {
    if (!speaking) process.stdout.write("\n🗣  ");
    speaking += msg.token;
    process.stdout.write(msg.token);
    if (msg.last) {
      process.stdout.write("\n");
      speaking = "";
      replyDone?.();
    }
  } else if (msg.type === "feedback") {
    console.log("\n(feedback)", JSON.stringify(msg.feedback, null, 2), `\n(est. cost ${msg.total})`);
  } else if (msg.type === "end") {
    console.log(`\n(character hung up: ${msg.handoffData ?? ""})`);
    ws.close();
  }
});
ws.on("close", () => { console.log("(call ended)"); process.exit(0); });

function say(line: string) {
  if (line === "/cut") {
    ws.send(JSON.stringify({ type: "interrupt", utteranceUntilInterrupt: speaking.split(" ").slice(0, 4).join(" "), durationUntilInterruptMs: 900 }));
    console.log("\n(caller cuts in)");
    speaking = "";
    return;
  }
  console.log(`\n👤 ${line}`);
  ws.send(JSON.stringify({ type: "prompt", voicePrompt: line, lang: "en-US", last: true }));
}

async function runScript(lines: string[]) {
  if (web) await new Promise((r) => setTimeout(r, 800)); // let the greeting arrive first
  for (const line of lines) {
    const done = new Promise<void>((r) => (replyDone = r));
    say(line);
    if (line === "/cut") { await new Promise((r) => setTimeout(r, 200)); continue; }
    // "...|/cut|..." cuts in shortly after the reply starts.
    await Promise.race([done, new Promise((r) => setTimeout(r, lines[lines.indexOf(line) + 1] === "/cut" ? 250 : 60_000))]);
  }
  await new Promise((r) => setTimeout(r, 300));
  if (web) ws.send(JSON.stringify({ type: "hangup" })); // server replies with feedback, then closes
  else ws.close();
}

function interactive() {
  console.log("(type what you say; /cut to interrupt; Ctrl+C to hang up)");
  const rl = createInterface({ input: process.stdin });
  rl.on("line", (line) => line.trim() && say(line.trim()));
  rl.on("close", () => ws.close());
}
