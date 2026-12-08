// One place that talks to the language model. `LLM_MODE=mock` swaps in a
// scripted fake so the whole call pipeline can be tested for free.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { config } from "./config.js";

export type Turn = Anthropic.MessageParam;

export interface Usage {
  input: number;
  cacheRead: number;
  cacheWrite: number;
  output: number;
}

export interface ReplyStream {
  /** Text pieces as the model writes them. */
  tokens: AsyncIterable<string>;
  /** Stop mid-reply (the caller interrupted). */
  abort(): void;
  /** Resolves after the reply ends, with token usage. */
  done: Promise<Usage>;
}

const client = config.llmMode === "claude" ? new Anthropic() : null;

/** Per-model request settings tuned for a live phone call: answer fast. */
function liveSettings(model: string) {
  if (model.includes("haiku")) return { thinking: { type: "disabled" as const }, effort: "low" as const };
  if (model.includes("sonnet")) return { thinking: { type: "between_tools" as const }, effort: "low" as const };
  return { thinking: undefined, effort: "low" as const }; // Opus: thinking stays on, low effort keeps it short
}

export function streamReply(system: string, turns: Turn[]): ReplyStream {
  if (!client) return mockReply(turns);
  const s = liveSettings(config.liveModel);
  const stream = client.messages.stream({
    model: config.liveModel,
    max_tokens: 1024,
    cache_control: { type: "ephemeral" },
    system,
    messages: turns,
    ...(s.thinking ? { thinking: s.thinking } : {}),
    output_config: { effort: s.effort },
  });
  async function* tokens() {
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
    }
  }
  const done = stream.finalMessage().then(
    (m) => toUsage(m.usage),
    () => ({ input: 0, cacheRead: 0, cacheWrite: 0, output: 0 }), // aborted: usage unknown
  );
  return { tokens: tokens(), abort: () => stream.abort(), done };
}

function toUsage(u: Anthropic.Usage): Usage {
  return {
    input: u.input_tokens,
    cacheRead: u.cache_read_input_tokens ?? 0,
    cacheWrite: u.cache_creation_input_tokens ?? 0,
    output: u.output_tokens,
  };
}

export const FeedbackSchema = z.object({
  said_well: z.string().describe("One line the caller said well, quoted, and why it worked."),
  say_differently: z.string().describe("One line to say differently: what they said, then a better version."),
  phrases: z.array(z.string()).describe("Exactly three short phrases worth practising for this kind of call."),
  summary: z.string().describe("One or two warm, specific sentences on how the call went."),
  thinking: z.string().describe("Head: how the content was organised (what came first, structure, clarity, knowledge of the field), with one concrete suggestion."),
  heart: z.string().describe("Heart: how the speaker listened and looked after the other person (empathy, tone, respect), with one concrete suggestion."),
  scores: z.object({
    overall: z.number().describe("0-100. 50 = got through it with real gaps, 70 = solid, 85 = strong, 95+ = exceptional. Be honest, not generous."),
    words: z.number().describe("1-5: clear, natural, fitting language."),
    thinking: z.number().describe("1-5: structure, priorities, knowledge of the situation."),
    heart: z.number().describe("1-5: listening, empathy, respect for the other person."),
  }).describe("Scores for the caller's performance. In a demonstration, score the professional the AI played."),
});
export type Feedback = z.infer<typeof FeedbackSchema>;

export async function writeFeedback(prompt: string): Promise<{ feedback: Feedback | null; usage: Usage }> {
  if (!client) {
    return {
      feedback: {
        said_well: "(mock) \"I led the project from start to finish\": clear ownership.",
        say_differently: "(mock) \"We did many things\" → \"I built the sign-up flow and cut drop-off by 20%.\"",
        phrases: ["(mock) Could you say more about...", "(mock) In my last role, I...", "(mock) What I learned was..."],
        summary: "(mock) A steady call with clear answers.",
        thinking: "(mock) You led with the result, which helped.",
        heart: "(mock) You thanked them warmly.",
        scores: { overall: 72, words: 4, thinking: 3, heart: 4 },
      },
      usage: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 },
    };
  }
  const res = await client.messages.parse({
    model: config.feedbackModel,
    max_tokens: 4000,
    messages: [{ role: "user", content: prompt }],
    output_config: { format: zodOutputFormat(FeedbackSchema), effort: "medium" },
  });
  return { feedback: res.parsed_output ?? null, usage: toUsage(res.usage) };
}

// ---- mock: canned replies so the pipeline runs with no API key ----
function mockReply(turns: Turn[]): ReplyStream {
  const last = turns[turns.length - 1];
  const heard = typeof last?.content === "string" ? last.content : "";
  const text = last?.role === "system"
    ? "Coach here. Try giving one concrete example with a number. Back to the call."
    : `Got it, you said: ${heard.slice(0, 60)}. Tell me a little more about that?`;
  let stopped = false;
  async function* tokens() {
    for (const word of text.split(/(?<= )/)) {
      if (stopped) return;
      await new Promise((r) => setTimeout(r, 30));
      yield word;
    }
  }
  return {
    tokens: tokens(),
    abort: () => { stopped = true; },
    done: Promise.resolve({ input: 0, cacheRead: 0, cacheWrite: 0, output: 0 }),
  };
}
