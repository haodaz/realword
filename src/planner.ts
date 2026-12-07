// The planner agent: the person says what they need in their own words; it asks
// a little, then proposes a practice as a card they can edit before starting.
import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";
import type { PlanInput } from "./plans.js";
import type { Scene } from "./scenes.js";

const client = config.llmMode === "claude" ? new Anthropic() : null;

function systemPrompt(scenes: Map<string, Scene>) {
  const list = [...scenes.values()]
    .map((s) => `- ${s.id}: ${s.title} (${s.group}). ${s.blurb} Default character: ${s.character}; language ${s.language}. Useful to know: ${s.setup}.`)
    .join("\n");
  return `You are the planner on Rehearsal Line, a service where people rehearse calls that matter by talking with an AI character: by phone or in the browser. Many users are not confident speakers or are speaking a second language.

Your job: understand what call the person needs to rehearse, then set up the practice with the propose_practice tool. The person sees it as a card, can edit it, and starts it themselves.

Practice scenes you can build on:
${list}

How to work:
- Reply in the language the person writes in. The practice itself can be in another language: English, Japanese, Spanish, French, Korean, Chinese and German all work, and the person can switch language in the middle of the practice (by saying so, or with the language menu).
- Keep messages short and warm. Ask at most one question at a time, and only what really changes the practice (for example the role or school, the person on the other end, their level). Two questions in total is usually enough. If they already gave enough, propose right away.
- Pick the closest scene and fill in the details from what they told you, in their words. Turn their situation into concrete material for the character: names, the role, the program, what happened, what they are afraid of, what they want to practise.
- Set level to gentle when they sound anxious or are beginners, tough only if they ask for it. Set pace to slow when they mention their speaking or listening is weak.
- Write title and details in the language the person chats in, so they can read and edit the card (the character understands any language). Write character and greeting in the practice language (greeting is what the character says first). Write feedbackLanguage as the language the person chatted in, unless they ask otherwise.
- After proposing, say in one sentence that they can adjust the card and start in the browser or by phone.
- Never invent facts about real companies, schools or people; use fictional names unless the person gives real ones.`;
}

function tool(scenes: Map<string, Scene>): Anthropic.Tool {
  return {
    name: "propose_practice",
    description: "Show the person a practice setup card they can edit and start. Call it once you know enough.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["sceneId", "title", "character", "language", "greeting", "details", "level", "pace", "feedbackLanguage"],
      properties: {
        sceneId: { type: "string", enum: [...scenes.keys()] },
        title: { type: "string", description: "Short name, e.g. 'Nursing school interview'." },
        character: { type: "string", description: "Who the person talks to, e.g. 'Dr. Lee, admissions officer at Westbrook School of Nursing'." },
        language: { type: "string", description: "BCP-47 code of the practice language, e.g. en-US, es-ES, fr-FR, ja-JP." },
        greeting: { type: "string", description: "The character's first line, in the practice language." },
        details: { type: "string", description: "The situation and goals for the character to use: specifics, fears, what to practise." },
        level: { type: "string", enum: ["gentle", "realistic", "tough"] },
        pace: { type: "string", enum: ["normal", "slow"] },
        feedbackLanguage: { type: "string", description: "Language for after-call feedback, e.g. 'Chinese (Simplified)'." },
      },
    },
  } as Anthropic.Tool;
}

export interface PlannerReply {
  messages: Anthropic.MessageParam[];
  text: string;
  proposal: PlanInput | null;
}

/**
 * One planner turn. `messages` is the chat so far in API format (kept by the
 * browser); `userText` is the new message.
 */
export async function plannerTurn(
  scenes: Map<string, Scene>,
  history: Anthropic.MessageParam[],
  userText: string,
): Promise<PlannerReply> {
  const messages = [...history];
  // If the last proposal is still open, close the tool call before the new message.
  const last = messages[messages.length - 1];
  const content: Anthropic.ContentBlockParam[] = [];
  if (last?.role === "assistant" && Array.isArray(last.content)) {
    for (const b of last.content) {
      if (b.type === "tool_use") {
        content.push({ type: "tool_result", tool_use_id: b.id, content: "Shown to the person as an editable card. They have not started it yet." });
      }
    }
  }
  content.push({ type: "text", text: userText });
  messages.push({ role: "user", content });

  if (!client) return mockTurn(messages, userText);

  const res = await client.messages.create({
    model: config.plannerModel,
    max_tokens: 4000,
    system: systemPrompt(scenes),
    tools: [tool(scenes)],
    messages,
    output_config: { effort: "low" },
  });
  messages.push({ role: "assistant", content: res.content as Anthropic.ContentBlockParam[] });
  const text = res.content.filter((b) => b.type === "text").map((b) => (b as Anthropic.TextBlock).text).join("\n").trim();
  const use = res.content.find((b) => b.type === "tool_use") as Anthropic.ToolUseBlock | undefined;
  let proposal = (use?.input as PlanInput) ?? null;
  let finalText = text;
  if (use) {
    // Let the planner add its one-line follow-up after the card.
    messages.push({ role: "user", content: [{ type: "tool_result", tool_use_id: use.id, content: "Shown to the person as an editable card." }] });
    const after = await client.messages.create({
      model: config.plannerModel, max_tokens: 1000, system: systemPrompt(scenes), tools: [tool(scenes)], messages,
      output_config: { effort: "low" },
    });
    messages.push({ role: "assistant", content: after.content as Anthropic.ContentBlockParam[] });
    const more = after.content.filter((b) => b.type === "text").map((b) => (b as Anthropic.TextBlock).text).join("\n").trim();
    finalText = [text, more].filter(Boolean).join("\n\n");
  }
  return { messages, text: finalText, proposal };
}

function mockTurn(messages: Anthropic.MessageParam[], userText: string): PlannerReply {
  const proposal: PlanInput = {
    sceneId: /school|admission|program|master|phd|mba/i.test(userText) ? "school-interview" : "interview",
    title: "(mock) Practice from your message",
    details: userText,
    level: "gentle",
    pace: "normal",
  };
  messages.push({ role: "assistant", content: "(mock planner) Here is a practice you can adjust and start." });
  return { messages, text: "(mock planner) Here is a practice you can adjust and start.", proposal };
}
