// The phone line. Twilio calls POST /twiml when someone dials the number; we
// answer with TwiML that connects the call to our WebSocket via ConversationRelay.
import { createServer, type IncomingMessage } from "node:http";
import twilio from "twilio";
import { WebSocketServer } from "ws";
import { afterCall } from "./afterCall.js";
import { config } from "./config.js";
import { loadScenes } from "./scenes.js";
import { CallSession } from "./session.js";

const scenes = loadScenes();
console.log(`[boot] scenes: ${[...scenes.keys()].join(", ")} | model: ${config.llmMode === "mock" ? "mock (free)" : config.liveModel}`);

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

function readBody(req: IncomingMessage): Promise<Record<string, string>> {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => resolve(Object.fromEntries(new URLSearchParams(raw))));
  });
}

function signatureOk(req: IncomingMessage, url: string, params: Record<string, string>) {
  if (config.skipSignature) return true;
  if (!config.twilioAuthToken) {
    console.warn("[auth] TWILIO_AUTH_TOKEN not set; rejecting request");
    return false;
  }
  const sig = req.headers["x-twilio-signature"];
  return typeof sig === "string" && twilio.validateRequest(config.twilioAuthToken, sig, url, params);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `https://${config.publicHost || req.headers.host}`);
  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/plain" }).end("Rehearsal Line is running.\n");
    return;
  }
  if (req.method === "POST" && url.pathname === "/twiml") {
    const params = await readBody(req);
    if (!signatureOk(req, url.toString(), params)) {
      res.writeHead(403).end();
      return;
    }
    const scene = scenes.get(url.searchParams.get("scene") || config.defaultScene) ?? scenes.get(config.defaultScene)!;
    const voice = scene.voice ? ` voice="${xml(scene.voice)}"` : "";
    const tts = scene.ttsProvider ? ` ttsProvider="${xml(scene.ttsProvider)}"` : "";
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="wss://${xml(config.publicHost || req.headers.host || "")}/relay" language="${xml(scene.language)}"${tts}${voice} welcomeGreeting="${xml(scene.greeting)}" interruptible="any" interruptSensitivity="medium">
      <Parameter name="scene" value="${xml(scene.id)}"/>
    </ConversationRelay>
  </Connect>
</Response>`;
    console.log(`[call] incoming from ${params.From ? params.From.slice(0, -4) + "****" : "?"} → scene ${scene.id}`);
    res.writeHead(200, { "content-type": "text/xml" }).end(twiml);
    return;
  }
  res.writeHead(404).end();
});

const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url || "/", `wss://${config.publicHost || req.headers.host}`);
  if (url.pathname !== "/relay" || !signatureOk(req, url.toString(), {})) {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws));
});

wss.on("connection", (ws) => {
  let session: CallSession | null = null;
  ws.on("message", (data) => {
    let msg: any;
    try { msg = JSON.parse(String(data)); } catch { return; }
    switch (msg.type) {
      case "setup": {
        const scene = scenes.get(msg.customParameters?.scene) ?? scenes.get(config.defaultScene)!;
        session = new CallSession(ws, scene, msg.callSid, msg.from || "");
        console.log(`[call] ${msg.callSid} connected, scene ${scene.id}`);
        break;
      }
      case "prompt":
        if (session && msg.last !== false && msg.voicePrompt?.trim()) {
          console.log(`[caller] ${msg.voicePrompt}`);
          void session.onPrompt(msg.voicePrompt.trim());
        }
        break;
      case "interrupt":
        session?.onInterrupt(msg.utteranceUntilInterrupt || "");
        break;
      case "error":
        console.error("[relay] error:", msg.description);
        break;
    }
  });
  ws.on("close", async () => {
    if (!session) return;
    const s = session;
    session = null;
    await s.close();
    await afterCall(s.record, s.scene);
  });
});

server.listen(config.port, () => {
  console.log(`[boot] listening on :${config.port}${config.publicHost ? ` (public: https://${config.publicHost})` : ""}`);
});
