// Rehearsal Line server.
// - Phone: Twilio calls POST /twiml; callers type a practice code (or get a quick
//   job interview) and are connected over ConversationRelay to WebSocket /relay.
// - Web: the app in /public chats with the planner (/api/planner), saves plans
//   (/api/plans) and practises in the browser over WebSocket /practice.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { randomBytes } from "node:crypto";
import twilio from "twilio";
import { WebSocketServer, type WebSocket } from "ws";
import { afterCall } from "./afterCall.js";
import { config } from "./config.js";
import { plannerTurn } from "./planner.js";
import { createPlan, getPlan, listPlans, planByCode, sceneForPlan, type PlanInput } from "./plans.js";
import { loadScenes, type Scene } from "./scenes.js";
import { CallSession } from "./session.js";
import { saveUpload } from "./uploads.js";
import { LANGUAGES } from "./languages.js";

const scenes = loadScenes();
const PUBLIC_DIR = new URL("../public/", import.meta.url).pathname;
console.log(`[boot] scenes: ${[...scenes.keys()].join(", ")} | model: ${config.llmMode === "mock" ? "mock (free)" : config.liveModel}`);

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 15_000_000) reject(new Error("body too large"));
    });
    req.on("end", () => resolve(raw));
  });
}

function signatureOk(req: IncomingMessage, url: string, params: Record<string, string>) {
  if (config.skipSignature) return true;
  if (!config.twilioAuthToken) {
    console.warn("[auth] TWILIO_AUTH_TOKEN not set; rejecting Twilio request");
    return false;
  }
  const sig = req.headers["x-twilio-signature"];
  return typeof sig === "string" && twilio.validateRequest(config.twilioAuthToken, sig, url, params);
}

const json = (res: ServerResponse, status: number, body: unknown) =>
  res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));

const twimlReply = (res: ServerResponse, body: string) =>
  res.writeHead(200, { "content-type": "text/xml" }).end(`<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n${body}\n</Response>`);

function connectTwiml(host: string, scene: Scene, params: Record<string, string>) {
  const voice = scene.voice ? ` voice="${xml(scene.voice)}"` : "";
  const tts = (scene.ttsProvider ? ` ttsProvider="${xml(scene.ttsProvider)}"` : "")
    + (scene.ttsLanguage ? ` ttsLanguage="${xml(scene.ttsLanguage)}"` : "")
    + (scene.hints ? ` hints="${xml(scene.hints)}"` : "");
  // Declare the other languages so the caller can switch mid-call.
  const langs = LANGUAGES.filter((l) => l.code !== scene.language)
    .map((l) => `\n      <Language code="${l.code}"${l.ttsProvider ? ` ttsProvider="${l.ttsProvider}" voice="${l.voice}"` : ""}/>`).join("");
  const extra = Object.entries(params).map(([k, v]) => `\n      <Parameter name="${xml(k)}" value="${xml(v)}"/>`).join("");
  return `  <Connect>
    <ConversationRelay url="wss://${xml(host)}/relay" language="${xml(scene.language)}"${tts}${voice} welcomeGreeting="${xml(scene.greeting)}" interruptible="any" interruptSensitivity="medium">${langs}${extra}
    </ConversationRelay>
  </Connect>`;
}

/** Recent practices for the home page. */
function recentPractices() {
  const dir = join(config.dataDir, "calls");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 20)
    .map((r) => ({
      callSid: r.callSid, title: r.title ?? r.scene, scene: r.scene, planId: r.planId, channel: r.channel ?? "phone",
      startedAt: r.startedAt, minutes: r.minutes, summary: r.feedback?.summary ?? null,
      scores: r.feedback?.scores ?? null, mode: r.mode ?? "you", callerTurns: (r.turns || []).filter((t: any) => t.role === "caller").length,
    }));
}


/** Language-specific artwork for a scene's character, keyed by language (e.g. "ja"). */
function languageVariants(id: string, img: (name: string) => string | undefined) {
  const dir = join(PUBLIC_DIR, "img");
  if (!existsSync(dir)) return {};
  const langs = readdirSync(dir)
    .map((f) => f.startsWith(id + "--") ? f.slice(id.length + 2).replace(/\.(webp|png|jpg)$/, "") : "")
    .filter((l) => /^[a-z]{2,3}$/.test(l));
  return Object.fromEntries(langs.map((l) => [l, { image: img(id + "--" + l), talk: img(id + "--" + l + "-talk") ?? null, blink: img(id + "--" + l + "-blink") ?? null }]));
}

// ---------- admin: every call, with quality numbers ----------
function allCalls() {
  const dir = join(config.dataDir, "calls");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
}
function summarize(r: any) {
  const turns: any[] = r.turns || [];
  const waits = turns.map((t) => t.waitMs).filter((n) => typeof n === "number");
  const fw: number[] = waits.length ? waits : r.firstWordMs || [];
  const sorted = [...fw].sort((a, b) => a - b);
  return {
    callSid: r.callSid, startedAt: r.startedAt, title: r.title ?? r.scene, scene: r.scene, channel: r.channel ?? "phone",
    from: r.from || "", minutes: r.minutes ?? null, callerTurns: turns.filter((t) => t.role === "caller").length,
    waitMedianMs: sorted.length ? sorted[sorted.length >> 1] : null, waitMaxMs: sorted.length ? sorted[sorted.length - 1] : null,
    interruptions: turns.filter((t) => t.interrupted).length, coach: r.coachCount ?? 0,
    cost: r.total ?? null, summary: r.feedback?.summary ?? null, recorded: !!r.recorded, mode: r.mode ?? null,
  };
}
/** Opened on this computer (not through the public tunnel): no admin code needed. */
function isLocal(req: IncomingMessage) {
  const host = String(req.headers.host || "");
  const viaTunnel = !!(req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"]);
  const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress || "");
  return local && !viaTunnel && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
}

async function admin(req: IncomingMessage, res: ServerResponse, url: URL) {
  const code = String(req.headers["x-admin-code"] || url.searchParams.get("code") || "");
  if (!isLocal(req) && (!config.adminCode || code !== config.adminCode)) return json(res, 401, { error: "admin code required" });
  const path = url.pathname;
  if (path === "/api/admin/calls") {
    return json(res, 200, allCalls().map(summarize).sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
  }
  if (path.startsWith("/api/admin/calls/")) {
    const sid = path.slice("/api/admin/calls/".length);
    const file = join(config.dataDir, "calls", `${sid}.json`);
    if (!/^[\w-]+$/.test(sid) || !existsSync(file)) return json(res, 404, { error: "not found" });
    return res.writeHead(200, { "content-type": "application/json" }).end(readFileSync(file));
  }
  if (path.startsWith("/api/admin/recording/")) {
    // Stream the call recording from Twilio (kept there, never stored here).
    const sid = path.slice("/api/admin/recording/".length);
    if (!/^CA[0-9a-f]{32}$/.test(sid)) return json(res, 400, { error: "bad call id" });
    const client = twilio(config.twilioAccountSid, config.twilioAuthToken);
    const [rec] = await client.recordings.list({ callSid: sid, limit: 1 });
    if (!rec) return json(res, 404, { error: "no recording" });
    const auth = "Basic " + Buffer.from(`${config.twilioAccountSid}:${config.twilioAuthToken}`).toString("base64");
    const audio = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.twilioAccountSid}/Recordings/${rec.sid}.mp3`, { headers: { Authorization: auth } });
    res.writeHead(audio.status, { "content-type": "audio/mpeg" });
    return res.end(Buffer.from(await audio.arrayBuffer()));
  }
  return json(res, 404, { error: "not found" });
}

const MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" };

function serveStatic(pathname: string, res: ServerResponse) {
  // Pretty URLs for extra static pages: /story serves public/story.html.
  const page = !extname(pathname) && pathname !== "/" && existsSync(join(PUBLIC_DIR, `${pathname.replace(/\/$/, "")}.html`));
  const rel = normalize(page ? `${pathname.replace(/\/$/, "")}.html` : pathname === "/" || !extname(pathname) ? "/index.html" : pathname).replace(/^(\.\.[/\\])+/, "");
  const file = join(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" }).end(readFileSync(file));
}

const server = createServer(async (req, res) => {
  const host = config.publicHost || req.headers.host || "";
  const url = new URL(req.url || "/", `https://${host}`);
  const path = url.pathname;
  try {
    // ---- phone (Twilio webhooks) ----
    if (req.method === "POST" && path === "/twiml/voices") {
      // Voice audition: the same line read by several Mandarin voices, so a person can choose by ear.
      const params = Object.fromEntries(new URLSearchParams(await readBody(req)));
      if (!signatureOk(req, url.toString(), params)) return res.writeHead(403).end();
      const line = "早上好！人都到齐了，林浩、陈雨、王敏都在。今天先听谁的？";
      const voices: [string, string][] = [
        ["一号", "Google.cmn-CN-Chirp3-HD-Aoede"], ["二号", "Google.cmn-CN-Chirp3-HD-Charon"],
        ["三号", "Google.cmn-CN-Wavenet-A"], ["四号", "Polly.Zhiyu-Neural"],
      ];
      return twimlReply(res, voices.map(([n, v]) => `  <Say language="cmn-CN" voice="Polly.Zhiyu-Neural">${n}。</Say>\n  <Say language="cmn-CN" voice="${v}">${line}</Say>\n  <Pause length="1"/>`).join("\n") + `\n  <Say language="cmn-CN" voice="Polly.Zhiyu-Neural">试听结束，谢谢。</Say>`);
    }
    if (req.method === "POST" && (path === "/twiml" || path === "/twiml/code")) {
      const params = Object.fromEntries(new URLSearchParams(await readBody(req)));
      if (!signatureOk(req, url.toString(), params)) return res.writeHead(403).end();
      const planId = url.searchParams.get("plan");
      const sceneId = url.searchParams.get("scene");
      let plan = planId ? getPlan(planId) : null;
      if (path === "/twiml/code") {
        plan = params.Digits ? planByCode(params.Digits) : null;
        if (!plan && params.Digits !== "*") {
          return twimlReply(res, `  <Say>Sorry, I couldn't find that code.</Say>\n  <Redirect>/twiml</Redirect>`);
        }
      } else if (!plan && !sceneId) {
        return twimlReply(res, `  <Gather input="dtmf" numDigits="4" finishOnKey="*" timeout="8" action="/twiml/code">
    <Say>Welcome to Rehearsal Line. Enter your four digit practice code. Or press star for a quick job interview.</Say>
  </Gather>
  <Redirect>/twiml?scene=${xml(config.defaultScene)}</Redirect>`);
      }
      const scene = plan ? sceneForPlan(plan, scenes) : scenes.get(sceneId || config.defaultScene) ?? scenes.get(config.defaultScene)!;
      console.log(`[call] incoming from ${params.From ? params.From.slice(0, -4) + "****" : "?"} → ${plan ? `plan ${plan.code}` : `scene ${scene.id}`}`);
      const notice = config.recordCalls ? `  <Say>This practice call is recorded so you can review it later.</Say>\n` : "";
      return twimlReply(res, notice + connectTwiml(host, scene, plan ? { plan: plan.id } : { scene: scene.id }));
    }

    // ---- web app API ----
    if (path === "/api/scenes" && req.method === "GET") {
      // Each scene may have a portrait at public/img/<id>.webp|png (drawn by scripts/draw.ts).
      const img = (id: string) => ["webp", "png", "jpg"].map((e) => `img/${id}.${e}`).find((p) => existsSync(join(PUBLIC_DIR, p)));
      return json(res, 200, {
        scenes: [...scenes.values()].map(({ brief, demo, ...s }) => ({
          ...s,
          // Video-call frames: neutral, mouth open (talking), eyes closed (blink).
          image: img(s.id) ?? null, talk: img(`${s.id}-talk`) ?? null, blink: img(`${s.id}-blink`) ?? null,
          cover: img(`cover-${s.id}`) ?? null,
          // The professional the AI plays in demo mode.
          pro: img(`pro-${s.id}`) ? { image: img(`pro-${s.id}`), talk: img(`pro-${s.id}-talk`) ?? null, blink: img(`pro-${s.id}-blink`) ?? null } : null,
          // Language variants: img/<id>--<lang>.webp (+ -talk, -blink), e.g. a Tokyo host for Japanese.
          variants: languageVariants(s.id, img),
        })),
        art: Object.fromEntries(["hero", "empty", "celebrate", "feature-ai", "feature-scenes", "feature-phone"].map((k) => [k, img(k) ?? null])),
      });
    }
    if (path === "/api/languages" && req.method === "GET") {
      return json(res, 200, LANGUAGES.map(({ code, name, native }) => ({ code, name, native })));
    }
    if (path === "/api/status" && req.method === "GET") {
      return json(res, 200, {
        llm: config.llmMode, liveModel: config.liveModel, plannerModel: config.plannerModel,
        phone: { number: config.twilioPhoneNumber || null, callMe: !!(config.twilioPhoneNumber && config.publicHost && config.callAllowlist.length) },
      });
    }
    if (path === "/api/planner" && req.method === "POST") {
      const body = JSON.parse(await readBody(req));
      if (typeof body.text !== "string" || !body.text.trim()) return json(res, 400, { error: "text required" });
      const out = await plannerTurn(scenes, Array.isArray(body.messages) ? body.messages : [], body.text.trim());
      return json(res, 200, out);
    }
    if (path === "/api/call" && req.method === "POST") {
      // "Call me": Twilio rings the person's phone and connects it to the practice.
      const { planId, to } = JSON.parse(await readBody(req));
      const plan = typeof planId === "string" ? getPlan(planId) : null;
      const number = String(to || "").replace(/[^\d+]/g, "");
      if (!plan) return json(res, 400, { error: "unknown practice" });
      if (!/^\+\d{8,15}$/.test(number)) return json(res, 400, { error: "Use the full number with country code, e.g. +1 212 555 1234." });
      if (!config.callAllowlist.includes(number)) return json(res, 403, { error: "This number isn't on the allowed list (CALL_ALLOWLIST)." });
      if (!config.twilioAccountSid || !config.twilioAuthToken || !config.twilioPhoneNumber || !config.publicHost) {
        return json(res, 503, { error: "Phone calls aren't set up yet (Twilio number or public address missing)." });
      }
      const client = twilio(config.twilioAccountSid, config.twilioAuthToken);
      const call = await client.calls.create({
        to: number,
        from: config.twilioPhoneNumber,
        url: `https://${config.publicHost}/twiml?plan=${plan.id}`,
        method: "POST",
        timeLimit: config.maxCallMinutes * 60 + 30,
      });
      console.log(`[call] calling ${number.slice(0, -4)}**** for plan ${plan.code}`);
      return json(res, 200, { callSid: call.sid, status: call.status });
    }
    if (path === "/api/upload" && req.method === "POST") {
      const body = JSON.parse(await readBody(req));
      try { return json(res, 200, await saveUpload(String(body.name || "file"), String(body.type || ""), String(body.data || ""))); }
      catch (err) { return json(res, 400, { error: err instanceof Error ? err.message : "upload failed" }); }
    }
    if (path === "/api/planner/stream" && req.method === "POST") {
      // Same as /api/planner, but streams NDJSON events so the person sees the work as it happens.
      const body = JSON.parse(await readBody(req));
      if (typeof body.text !== "string" || !body.text.trim()) return json(res, 400, { error: "text required" });
      res.writeHead(200, { "content-type": "application/x-ndjson", "cache-control": "no-cache" });
      const send = (ev: object) => res.write(JSON.stringify(ev) + "\n");
      try {
        const atts = Array.isArray(body.attachments) ? body.attachments.filter((a: any) => /^[0-9a-f]{16}$/.test(a?.id)).slice(0, 5) : [];
        const out = await plannerTurn(scenes, Array.isArray(body.messages) ? body.messages : [], body.text.trim(), send, body.lang === "zh" ? "zh" : "en", atts);
        send({ type: "done", ...out });
      } catch (err) {
        send({ type: "error", message: err instanceof Error ? err.message : "planner failed" });
      }
      return res.end();
    }
    if (path === "/api/plans" && req.method === "POST") {
      const input = JSON.parse(await readBody(req)) as PlanInput;
      return json(res, 200, createPlan(input, scenes));
    }
    if (path === "/api/plans" && req.method === "GET") return json(res, 200, listPlans().slice(0, 20));
    if (path.startsWith("/api/plans/") && req.method === "GET") {
      const plan = getPlan(path.slice("/api/plans/".length));
      return plan ? json(res, 200, plan) : json(res, 404, { error: "not found" });
    }
    if (path === "/api/practices" && req.method === "GET") return json(res, 200, recentPractices());
    if (path.startsWith("/api/admin/")) return admin(req, res, url);
    if (path.startsWith("/api/practices/") && req.method === "GET") {
      const sid = path.slice("/api/practices/".length);
      const file = join(config.dataDir, "calls", `${sid}.json`);
      if (!/^[\w-]+$/.test(sid) || !existsSync(file)) return json(res, 404, { error: "not found" });
      return res.writeHead(200, { "content-type": "application/json" }).end(readFileSync(file));
    }

    if (req.method === "GET") return serveStatic(path, res);
    res.writeHead(404).end();
  } catch (err) {
    console.error("[http]", path, err);
    json(res, 500, { error: err instanceof Error ? err.message : "server error" });
  }
});

// ---- live conversations: /relay (Twilio phone) and /practice (browser) ----
const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url || "/", `wss://${config.publicHost || req.headers.host}`);
  const channel = url.pathname === "/relay" ? "phone" : url.pathname === "/practice" ? "web" : null;
  if (!channel || (channel === "phone" && !signatureOk(req, url.toString(), {}))) {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => handleLive(ws, channel));
});

function handleLive(ws: WebSocket, channel: "phone" | "web") {
  let session: CallSession | null = null;
  const end = async () => {
    if (!session) return;
    const s = session;
    session = null;
    await s.close();
    const result = await afterCall(s.record, s.scene);
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify({ type: "feedback", callSid: s.record.callSid, ...result }));
      ws.close();
    }
  };
  ws.on("message", (data) => {
    let msg: any;
    try { msg = JSON.parse(String(data)); } catch { return; }
    switch (msg.type) {
      case "setup": {
        if (session) return;
        const plan = msg.customParameters?.plan ? getPlan(msg.customParameters.plan) : null;
        const scene = plan ? sceneForPlan(plan, scenes) : scenes.get(msg.customParameters?.scene) ?? scenes.get(config.defaultScene)!;
        const callSid = channel === "web" ? `WEB-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}` : msg.callSid;
        session = new CallSession(ws, scene, callSid, msg.from || "", { planId: plan?.id, channel });
        console.log(`[${channel}] ${callSid} connected: ${scene.title}`);
        if (channel === "phone" && config.recordCalls && config.twilioAccountSid) {
          twilio(config.twilioAccountSid, config.twilioAuthToken).calls(callSid).recordings.create({ recordingChannels: "dual" })
            .then(() => { if (session) session.record.recorded = true; })
            .catch((e) => console.error("[record] failed:", e.message));
        }
        if (channel === "web") ws.send(JSON.stringify({ type: "started", callSid, title: scene.title, character: scene.character, language: scene.language }));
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
      case "switchLanguage": // browser control
        if (session && typeof msg.code === "string") void session.switchLanguage(msg.code, String(msg.name || msg.code));
        break;
      case "hangup": // browser only
        void end();
        break;
      case "error":
        console.error("[relay] error:", msg.description);
        break;
    }
  });
  ws.on("close", () => void end());
}

server.listen(config.port, () => {
  console.log(`[boot] open http://localhost:${config.port}${config.publicHost ? ` (public: https://${config.publicHost})` : ""}`);
});
