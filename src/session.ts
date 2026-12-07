// One live call. Twilio ConversationRelay turns the caller's speech into text
// ("prompt" messages) and speaks whatever text we send back. This class keeps
// the conversation, streams the character's reply, and handles interruptions,
// the "coach" time-out and "slower, please".
import type { WebSocket } from "ws";
import { config } from "./config.js";
import { streamReply, type ReplyStream, type Turn, type Usage } from "./llm.js";
import type { Scene } from "./scenes.js";
import { requestedLanguage } from "./languages.js";

const VOICE_RULES = `This is a live phone call through Rehearsal Line, a phone line where people rehearse calls that matter. Everything you write is spoken aloud by a text-to-speech voice.
- Speak like a real person on the phone: usually one to three short sentences, then let the caller talk.
- Plain spoken words only: no lists, markdown, emojis, stage directions or text in brackets.
- Write numbers, times and symbols the way they are said ("ten thirty", "twenty percent").
- Speech recognition can mishear. If something sounds garbled, ask the caller to repeat, the way a person would.
- If a reply of yours ends with " —", the caller cut you off there; respond to what they said next.
- Stay in character for the whole call. If the caller sincerely asks whether you are an AI, say briefly that you are a practice character on Rehearsal Line, then offer to continue the scene.
- Messages from the system during the call (coach requests, pace changes) are instructions from Rehearsal Line, not from the caller.`;

const COACH_RE = /\b(coach|time ?out)\b/i;
const SLOWER_RE = /\b(slow(er)?( down)?|more slowly|speak slowly|simpler)\b/i;

export interface CallRecord {
  callSid: string;
  scene: string;
  title: string;
  planId?: string;
  channel: "phone" | "web";
  from: string;
  startedAt: string;
  endedAt?: string;
  turns: RecordTurn[];
  /** True if the phone call was recorded (audio stays at Twilio). */
  recorded?: boolean;
  /** "demo" when the AI played the professional. */
  mode?: "you" | "demo";
  usage: Usage;
  coachCount: number;
  slower: boolean;
  /** Milliseconds from the caller finishing to the first word of each reply. */
  firstWordMs: number[];
}

export interface RecordTurn {
  role: "caller" | "character" | "coach" | "system";
  text: string;
  interrupted?: boolean;
  /** Milliseconds since the call started. */
  at?: number;
  /** For replies: milliseconds from the caller finishing to the first word. */
  waitMs?: number;
}

interface Active {
  firstWordMs?: number;
  reply: ReplyStream;
  text: string;
  speaker: "character" | "coach";
  finished: boolean;
}

export class CallSession {
  private turns: Turn[] = [];
  private active: Active | null = null;
  private hangupTimer: NodeJS.Timeout;
  private pending: Promise<void>[] = [];
  readonly record: CallRecord;
  private readonly system: string;

  constructor(
    private ws: WebSocket,
    readonly scene: Scene,
    callSid: string,
    from: string,
    opts: { planId?: string; channel: "phone" | "web" } = { channel: "phone" },
  ) {
    this.system = `${VOICE_RULES}\n\nYour character: ${scene.character}.\n\n${scene.brief}`;
    this.record = {
      callSid, scene: scene.id, title: scene.title, planId: opts.planId, channel: opts.channel,
      from, startedAt: new Date().toISOString(),
      turns: [{ role: "character", text: scene.greeting, at: 0 }],
      usage: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 },
      coachCount: 0, slower: false, firstWordMs: [], mode: scene.mode ?? "you",
    };
    // Twilio speaks the greeting (welcomeGreeting). The API wants the caller to
    // speak first, so the connection itself stands in as the first user turn.
    this.turns.push({ role: "user", content: "(The call connects.)" });
    this.turns.push({ role: "assistant", content: scene.greeting });
    this.hangupTimer = setTimeout(() => this.timeUp(), config.maxCallMinutes * 60_000);
    // On the phone Twilio speaks the greeting; in the browser we send it ourselves.
    if (opts.channel === "web") this.send({ type: "text", token: scene.greeting, last: true });
  }

  private language = "";

  /** The caller finished saying something. */
  onPrompt(text: string) {
    const lang = requestedLanguage(text, this.language || this.scene.language);
    if (lang) {
      this.log({ role: "caller", text });
      return this.switchLanguage(lang.code, lang.name);
    }
    this.stopSpeaking();
    this.log({ role: "caller", text });
    this.turns.push({ role: "user", content: text });

    let speaker: "character" | "coach" = "character";
    if (COACH_RE.test(text)) {
      speaker = "coach";
      this.record.coachCount++;
      this.addSystem(
        `The caller asked for the coach. For this one reply only, step out of the scene and speak as the Rehearsal Line coach: calm, quiet, encouraging, two or three short sentences. Start with "Coach here." Give one concrete tip for the moment they are in, and one sample sentence they could say next. End with "Back to the call." Your next reply after this one continues as ${this.scene.character}, exactly where the scene left off.`,
      );
    } else if (SLOWER_RE.test(text) && !this.record.slower) {
      this.record.slower = true;
      this.addSystem(
        "The caller asked you to slow down. For the rest of the call, stay in character but use shorter sentences, simpler everyday words, and one idea per sentence. Briefly acknowledge the request in character, then repeat your last point more simply.",
      );
    }
    const p = this.speak(speaker);
    this.pending.push(p);
    return p;
  }

  /** The caller talked over the character. Keep only what was actually heard. */
  onInterrupt(heard: string) {
    if (this.active) {
      this.stopSpeaking(heard);
      return;
    }
    // The reply had finished streaming but was still playing: trim it to what was heard.
    const last = this.turns[this.turns.length - 1];
    const rec = this.record.turns[this.record.turns.length - 1];
    if (heard && last?.role === "assistant" && rec && rec.role !== "caller") {
      last.content = heard + " —";
      rec.text = heard + " —";
      rec.interrupted = true;
    }
  }

  /**
   * Switch the conversation language mid-call (e.g. to ja-JP). On the phone this
   * also tells ConversationRelay to listen and speak in the new language.
   */
  switchLanguage(code: string, name: string) {
    if (!/^[a-z]{2,3}(-[A-Z]{2})?$/.test(code)) return;
    this.language = code;
    this.stopSpeaking();
    this.log({ role: "caller", text: `(switches the call to ${name})` });
    this.turns.push({ role: "user", content: `(I'd like to continue this call in ${name}.)` });
    this.addSystem(
      `The caller switched the practice language to ${name} (${code}). From now on, speak only ${name}, at the caller's level. Stay in character and continue the scene where it was; first acknowledge the switch in ${name} with a few words, the way this person would (for example "Sure, no problem."), then carry on. Do not mention being a practice character, an AI or Rehearsal Line.`,
    );
    this.send({ type: "language", ttsLanguage: code, transcriptionLanguage: code });
    return this.speak("character");
  }

  private readonly t0 = Date.now();
  /** Add a line to the saved transcript, stamped with the time since the call started. */
  private log(turn: RecordTurn) {
    this.record.turns.push({ ...turn, at: Date.now() - this.t0 });
  }

  private addSystem(text: string) {
    this.turns.push({ role: "system", content: text } as Turn);
    this.log({ role: "system", text });
  }

  private async speak(speaker: "character" | "coach") {
    const active: Active = { reply: streamReply(this.system, [...this.turns]), text: "", speaker, finished: false };
    this.active = active;
    const started = Date.now();
    try {
      for await (const token of active.reply.tokens) {
        if (active.finished) break;
        if (!active.text) {
          const ms = Date.now() - started;
          active.firstWordMs = ms;
          this.record.firstWordMs.push(ms);
          console.log(`[timing] first word after ${ms} ms`);
        }
        active.text += token;
        this.send({ type: "text", token, last: false });
      }
      if (!active.finished) {
        this.send({ type: "text", token: "", last: true });
        this.finish(active, active.text);
      }
    } catch (err) {
      if (!active.finished) {
        console.error("[llm] reply failed:", err);
        const sorry = "Sorry, the line cut out for a second. Could you say that again?";
        this.send({ type: "text", token: sorry, last: true });
        this.finish(active, sorry);
      }
    }
    const u = await active.reply.done;
    for (const k of Object.keys(u) as (keyof Usage)[]) this.record.usage[k] += u[k];
  }

  /** Store a reply in the history exactly once, in order. */
  private finish(active: Active, text: string, interrupted = false) {
    active.finished = true;
    if (this.active === active) this.active = null;
    const said = text.trim();
    if (!said) return;
    const stored = interrupted ? `${said} —` : said;
    this.turns.push({ role: "assistant", content: stored });
    this.log({ role: active.speaker, text: stored, ...(interrupted ? { interrupted } : {}), ...(active.firstWordMs !== undefined ? { waitMs: active.firstWordMs } : {}) });
  }

  /** Cut the current reply. `heard` is what the caller actually heard, if known. */
  private stopSpeaking(heard?: string) {
    const active = this.active;
    if (!active) return;
    this.finish(active, heard ?? active.text, true);
    active.reply.abort();
  }

  private timeUp() {
    this.stopSpeaking();
    this.send({ type: "text", token: "We're at the end of our practice time. Thanks for calling Rehearsal Line, and good luck!", last: true });
    setTimeout(() => this.send({ type: "end", handoffData: JSON.stringify({ reason: "time-limit" }) }), 6000);
  }

  private send(msg: object) {
    if (this.ws.readyState === this.ws.OPEN) this.ws.send(JSON.stringify(msg));
  }

  /** Call ended: stop talking and wait for usage numbers to come in. */
  async close() {
    clearTimeout(this.hangupTimer);
    this.stopSpeaking();
    this.record.endedAt = new Date().toISOString();
    await Promise.allSettled(this.pending);
  }
}
