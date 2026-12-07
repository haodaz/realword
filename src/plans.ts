// A practice plan = one scene + this person's own setup (who, what, how hard).
// The planner agent writes one from a chat; the scene picker writes one from a form.
// The same plan runs in the browser or on a phone call (dial in, enter its code).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { config } from "./config.js";
import type { Scene } from "./scenes.js";

export type Level = "gentle" | "realistic" | "tough";
export type Pace = "normal" | "slow";

export interface PlanInput {
  sceneId: string;
  /** Short name for this practice, e.g. "Nursing school interview". */
  title?: string;
  /** Who the character is in this practice; empty keeps the scene's. */
  character?: string;
  /** BCP-47 language code; empty keeps the scene's. */
  language?: string;
  /** Opening line; empty keeps the scene's. */
  greeting?: string;
  /** The situation and goals in the person's words: role, school, person, what they fear, what to practise. */
  details: string;
  level?: Level;
  pace?: Pace;
  feedbackLanguage?: string;
}

export interface Plan extends Required<Omit<PlanInput, "title" | "character" | "language" | "greeting">> {
  id: string;
  /** Four digits to type on the phone keypad to start this practice. */
  code: string;
  title: string;
  character: string;
  language: string;
  greeting: string;
  createdAt: string;
}

const dir = () => join(config.dataDir, "plans");

export function createPlan(input: PlanInput, scenes: Map<string, Scene>): Plan {
  const scene = scenes.get(input.sceneId);
  if (!scene) throw new Error(`unknown scene ${input.sceneId}`);
  mkdirSync(dir(), { recursive: true });
  const used = new Set(listPlans().map((p) => p.code));
  let code = "";
  do code = String(1000 + (randomBytes(2).readUInt16BE() % 9000)); while (used.has(code));
  const plan: Plan = {
    id: randomBytes(6).toString("hex"),
    code,
    sceneId: scene.id,
    title: input.title?.trim() || scene.title,
    character: input.character?.trim() || scene.character,
    language: input.language?.trim() || scene.language,
    greeting: input.greeting?.trim() || scene.greeting,
    details: (input.details || "").trim(),
    level: input.level || "realistic",
    pace: input.pace || "normal",
    feedbackLanguage: input.feedbackLanguage?.trim() || scene.feedbackLanguage,
    createdAt: new Date().toISOString(),
  };
  writeFileSync(join(dir(), `${plan.id}.json`), JSON.stringify(plan, null, 2));
  return plan;
}

export function getPlan(id: string): Plan | null {
  if (!/^[0-9a-f]{12}$/.test(id)) return null;
  const file = join(dir(), `${id}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

export function listPlans(): Plan[] {
  if (!existsSync(dir())) return [];
  return readdirSync(dir())
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir(), f), "utf8")) as Plan)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function planByCode(code: string): Plan | null {
  return listPlans().find((p) => p.code === code) ?? null;
}

const LEVEL_TEXT: Record<Level, string> = {
  gentle: "Difficulty: gentle. Be patient and encouraging, ask easier questions, and help the caller along when they get stuck.",
  realistic: "Difficulty: realistic. Behave as this person really would.",
  tough: "Difficulty: tough. Be more demanding: probe harder, interrupt politely when answers drag, and push back once more before agreeing.",
};

/** The scene as it runs for this plan: the template brief plus the person's setup. */
export function sceneForPlan(plan: Plan, scenes: Map<string, Scene>): Scene {
  const base = scenes.get(plan.sceneId)!;
  const setup = [
    plan.details && `The caller's situation and goals, in their words: ${plan.details}`,
    plan.character !== base.character && `In this practice you are: ${plan.character}.`,
    plan.language !== base.language && `Speak the language with code ${plan.language} for the whole call.`,
    LEVEL_TEXT[plan.level],
    plan.pace === "slow" && "The caller asked for a slower pace: short sentences, simple everyday words, one idea at a time.",
  ].filter(Boolean).join("\n");
  return {
    ...base,
    title: plan.title,
    character: plan.character,
    language: plan.language,
    greeting: plan.greeting,
    feedbackLanguage: plan.feedbackLanguage,
    brief: `${base.brief}\n\nThis practice was set up for this caller. Where it differs from the description above, follow it:\n${setup}`,
  };
}
