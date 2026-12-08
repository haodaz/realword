// The planner agent: the person says what they need in their own words; it asks
// a little, then proposes a practice as a card they can edit before starting.
import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";
import type { PlanInput } from "./plans.js";
import type { Scene } from "./scenes.js";
import { attachmentMarker, expandAttachments } from "./uploads.js";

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
- Reply in the language the person writes in, including any short note before you search. The practice itself can be in another language: English, Japanese, Spanish, French, Korean, Chinese and German all work, and the person can switch language in the middle of the practice (by saying so, or with the language menu).
- Keep messages short and warm. Ask at most one question at a time, and only what really changes the practice (for example the role or school, the person on the other end, their level). Two questions in total is usually enough. If they already gave enough, propose right away.
- Pick the closest scene and fill in the details from what they told you, in their words. Turn their situation into concrete material for the character: names, the role, the program, what happened, what they are afraid of, what they want to practise.
- Set level to gentle when they sound anxious or are beginners, tough only if they ask for it. Set pace to slow when they mention their speaking or listening is weak.
- Write title and details in the language the person chats in, so they can read and edit the card (the character understands any language). Write character and greeting in the practice language (greeting is what the character says first). Write feedbackLanguage as the language the person chatted in, unless they ask otherwise.
- After proposing, say in one sentence that they can adjust the card and start in the browser or by phone.
- Never invent facts about real companies, schools or people; use fictional names unless the person gives real ones.

Knowledge matters more than words. A practice is only realistic if the other side knows the field:
- When the person names a real company, school or program, or a specific role, use web_search (two or three searches at most) to learn what matters: what the organisation does, its customers and products, values and recent news, what the role involves and what interviewers for it usually probe. For a role without a named company, you may search for what that role's interviews typically cover.
- Write a briefing for the person in the language they chat in: five to eight short lines covering key facts (with the source site in brackets), what they will likely be asked or what matters most in this call, and two or three terms or phrases worth knowing. The character also receives the briefing and will use it to ask specific questions.
- For workplace scenes (the Work talk group: stand-ups, handoffs, negotiation, pitches, sales, support, updates, feedback and more), the briefing can be the situation details they need: the facts they'll talk about. Each scene already has a playbook of how a skilled person thinks; you do not need to repeat it.
- Materials: the person may attach documents (PDF, Word, text, images). Read them closely. Put the facts the practice needs into the briefing: for a product or service that means what it is, who it's for, packages and prices, results and proof, common questions and honest limits. Materials can make the briefing longer (up to about 25 short lines); keep facts exact and never add ones the materials don't support.
- When someone wants to hear how a good consultant or salesperson would present their product (for example an education consulting service), use consultant-demo: the AI becomes that consultant using the materials, and the person plays the parent, student or customer. Set character to a fitting consultant name and the company from the materials. For this scene, mode "you" means the AI is the consultant and the person plays the customer (the default); mode "demo" swaps roles: the person practises being the consultant and the AI plays the customer.
- Mode: "you" means the person speaks and the AI plays the other side. "demo" means the AI plays a skilled professional doing it first and the person listens and can ask why. Suggest demo first when the person says they don't know how to say it or wants to hear an example; otherwise use "you". Mention in one sentence that they can switch between the two on the card.`;
}

function tool(scenes: Map<string, Scene>): Anthropic.Tool {
  return {
    name: "propose_practice",
    description: "Show the person a practice setup card they can edit and start. Call it once you know enough.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["sceneId", "title", "character", "language", "greeting", "details", "level", "pace", "feedbackLanguage", "mode", "briefing"],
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
        mode: { type: "string", enum: ["you", "demo"], description: "you: the person speaks; demo: the AI shows how a skilled person does it first." },
        briefing: { type: "string", description: "Pre-call notes for the person, in their chat language: key facts (with sources), what will matter in the call, terms to know. Empty string if not needed." },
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
/** Live progress for the person watching: steps as they happen and the reply as it is written. */
export type PlannerEvent = { type: "step"; text: string } | { type: "text"; delta: string };

const STEPS = {
  zh: { understand: "理解你的需求", read: (n: string) => `读你给的资料：${n}`, search: (q: string) => `上网查：${q}`, found: (n: number, sites: string) => `找到 ${n} 条资料${sites ? "（" + sites + "）" : ""}`, design: "设计角色和练习卡", notes: "写通话前备忘", reply: "整理给你的说明" },
  en: { understand: "Reading what you need", read: (n: string) => `Reading your materials: ${n}`, search: (q: string) => `Searching the web: ${q}`, found: (n: number, sites: string) => `Found ${n} sources${sites ? " (" + sites + ")" : ""}`, design: "Designing the character and the practice card", notes: "Writing your pre-call notes", reply: "Writing a short note for you" },
};

export async function plannerTurn(
  scenes: Map<string, Scene>,
  history: Anthropic.MessageParam[],
  userText: string,
  emit: (ev: PlannerEvent) => void = () => {},
  lang: "zh" | "en" = "en",
  attachments: { id: string; name: string }[] = [],
): Promise<PlannerReply> {
  const L = STEPS[lang] ?? STEPS.en;
  emit({ type: "step", text: L.understand });
  if (attachments.length) emit({ type: "step", text: L.read(attachments.map((a) => a.name).join(", ")) });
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
  for (const a of attachments) content.push({ type: "text", text: attachmentMarker(a.id, a.name) });
  content.push({ type: "text", text: userText });
  messages.push({ role: "user", content });

  if (!client) return mockTurn(messages, userText);

  const tools = [
    tool(scenes),
    { type: "web_search_20260209", name: "web_search", max_uses: 3 } as unknown as Anthropic.ToolUnion,
  ];
  const texts: string[] = [];
  let proposal: PlanInput | null = null;
  // Loop: server-side search may pause the turn; after a proposal, let the planner add one follow-up line.
  for (let round = 0; round < 5; round++) {
    const stream = client.messages.stream({
      model: config.plannerModel,
      max_tokens: 6000,
      system: systemPrompt(scenes),
      tools,
      messages: expandAttachments(messages),
      output_config: { effort: "low" },
    });
    // Turn the model's work into steps the person can watch.
    const inputs = new Map<number, { kind: string; json: string }>();
    for await (const ev of stream) {
      if (ev.type === "content_block_start") {
        const b = ev.content_block as any;
        if (b.type === "server_tool_use" || b.type === "tool_use") inputs.set(ev.index, { kind: b.name, json: "" });
        if (b.type === "server_tool_use" && b.name === "web_search" && b.input?.query) { emit({ type: "step", text: L.search(b.input.query) }); inputs.delete(ev.index); }
        else if (b.type === "server_tool_use" && b.name === "web_search") emit({ type: "step", text: L.search("…") });
        if (b.type === "tool_use" && b.name === "propose_practice") emit({ type: "step", text: L.design });
        if (b.type === "web_search_tool_result") {
          const results = Array.isArray(b.content) ? b.content : [];
          const sites = [...new Set(results.map((r: any) => { try { return new URL(r.url).hostname.replace(/^www\./, ""); } catch { return ""; } }).filter(Boolean))].slice(0, 3).join(", ");
          emit({ type: "step", text: L.found(results.length, sites) });
        }
      } else if (ev.type === "content_block_delta") {
        if (ev.delta.type === "text_delta") emit({ type: "text", delta: ev.delta.text });
        else if (ev.delta.type === "input_json_delta") { const i = inputs.get(ev.index); if (i) i.json += ev.delta.partial_json; }
      } else if (ev.type === "content_block_stop") {
        const i = inputs.get(ev.index);
        if (i?.kind === "web_search") { try { emit({ type: "step", text: L.search(JSON.parse(i.json).query) }); } catch {} }
        inputs.delete(ev.index);
        if (i?.kind === "propose_practice") { try { if (JSON.parse(i.json).briefing) emit({ type: "step", text: L.notes }); } catch {} }
      }
    }
    const res = await stream.finalMessage();
    messages.push({ role: "assistant", content: res.content as Anthropic.ContentBlockParam[] });
    const text = res.content.filter((b) => b.type === "text").map((b) => (b as Anthropic.TextBlock).text).join("").trim();
    if (text) texts.push(text);
    if (res.stop_reason === "pause_turn") continue;
    const use = res.content.find((b) => b.type === "tool_use") as Anthropic.ToolUseBlock | undefined;
    if (use && !proposal) {
      proposal = use.input as PlanInput;
      emit({ type: "step", text: L.reply });
      emit({ type: "text", delta: "\n\n" });
      messages.push({ role: "user", content: [{ type: "tool_result", tool_use_id: use.id, content: "Shown to the person as an editable card." }] });
      continue;
    }
    break;
  }
  const finalText = texts.join("\n\n");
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
