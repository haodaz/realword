import "dotenv/config";
import { config as loadEnv } from "dotenv";

loadEnv({ path: new URL("../.env.local", import.meta.url).pathname, override: true });

const env = process.env;

export const config = {
  port: Number(env.PORT || 8080),
  /** Public host Twilio reaches, e.g. abc123.ngrok.app (no scheme). */
  publicHost: env.PUBLIC_HOST || "",
  /** "claude" calls the Anthropic API; "mock" uses canned replies (free). */
  llmMode: (env.LLM_MODE || (env.ANTHROPIC_API_KEY ? "claude" : "mock")) as "claude" | "mock",
  liveModel: env.LIVE_MODEL || "claude-haiku-5-5",
  feedbackModel: env.FEEDBACK_MODEL || "claude-opus-5-5",
  /** The chat agent that sets up practices. */
  plannerModel: env.PLANNER_MODEL || "claude-opus-5-5",
  defaultScene: env.DEFAULT_SCENE || "interview",
  /** Hard stop so a forgotten call can't run up the bill. */
  maxCallMinutes: Number(env.MAX_CALL_MINUTES || 10),
  twilioAuthToken: env.TWILIO_AUTH_TOKEN || "",
  twilioAccountSid: env.TWILIO_ACCOUNT_SID || "",
  /** The Twilio number calls come from (E.164, e.g. +12125551234). */
  twilioPhoneNumber: env.TWILIO_PHONE_NUMBER || "",
  /** "Call me" only rings these numbers (comma-separated E.164), so nobody can use the app to call anyone else. */
  /** Password for the admin page (/admin). Empty = admin page disabled. */
  adminCode: env.ADMIN_CODE || "",
  /** Record phone calls (audio stays at Twilio; callers hear a notice first). Off unless "1". */
  recordCalls: env.RECORD_CALLS === "1",
  callAllowlist: (env.CALL_ALLOWLIST || "").split(",").map((s) => s.replace(/[^\d+]/g, "")).filter(Boolean),
  /** Skip X-Twilio-Signature checks (local simulator only). */
  skipSignature: env.SKIP_TWILIO_SIGNATURE === "1",
  dataDir: new URL("../data/", import.meta.url).pathname,
};

/** USD per million tokens (input, cache read, cache write 5m, output). Update when prices change. */
export const PRICES: Record<string, [number, number, number, number]> = {
  "claude-haiku-5-5": [0.1, 0.01, 0.125, 0.5],
  "claude-sonnet-5-5": [2, 0.1, 2.5, 10],
  "claude-opus-5-5": [4, 0.2, 5, 20],
};
/** Twilio list prices used for the per-call estimate (US, Oct 2026). */
export const TWILIO_PER_MIN = { conversationRelay: 0.07, inboundLocal: 0.0085 };
