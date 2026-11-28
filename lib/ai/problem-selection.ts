import { z } from "zod";

import { PROBLEM_TYPES, type ProblemPickOutput, type ProblemType } from "@/lib/contracts";

/**
 * Pure part of problem selection (docs/PLAN.md, flow step 2 and
 * POST /api/sessions): when the teacher opens a session, the AI picks 3 to 5
 * problems of the topic from the prepared bank, taking into account the
 * mistakes the class already made (memory), and explains each pick to the
 * teacher. The AI only CHOOSES; it never invents problems.
 * The AI call lives in `lib/ai/select-problems.ts`.
 */

export const MIN_PICKS = 3;
export const MAX_PICKS = 5;
const MAX_REASON_LENGTH = 300;

/** A bank problem as the selector sees it (no solution needed). */
export type BankProblem = {
  id: string;
  type: ProblemType;
  title: string;
  statement: string;
  difficulty: number;
  targetMisconceptions: readonly string[];
};

/** A misconception of the topic and how present it is in the class memory. */
export type ClassMisconception = {
  code: string;
  concept: string;
  description: string;
  /**
   * Students of the class with this misconception in their memory and
   * `resolved = false` (any confidence), from `student_misconceptions`.
   */
  studentCount: number;
};

export type SelectionInput = {
  topicName: string;
  problems: readonly BankProblem[];
  classSize: number;
  /** Topic catalog with class memory; studentCount 0 when nobody has it. */
  misconceptions: readonly ClassMisconception[];
  /** Problems of this topic already used in earlier sessions of the class. */
  previouslyUsed: readonly string[];
};

/** Structured Outputs schema: ids limited to the topic's problems. */
export function buildSelectionSchema(problemIds: readonly string[]) {
  return z.object({
    problems: z.array(
      z.object({
        problemId: z.enum(problemIds as [string, ...string[]]),
        reason: z.string(),
      }),
    ),
  });
}
export type SelectionAiOutput = z.infer<ReturnType<typeof buildSelectionSchema>>;

const SYSTEM_PROMPT = `You help a programming teacher prepare a live class session for beginners. From the prepared problem bank of one topic, choose the problems the class will solve today, in order.

Rules:
- Choose between ${MIN_PICKS} and ${MAX_PICKS} problems, only from the bank, each one at most once.
- Include at least one "blocks" problem AND at least one "explain" problem (when the bank has both types).
- Order them from easier to harder (difficulty 1 to 3).
- Use the class memory: favour problems whose target misconceptions many students still have. If the class has no memory yet, cover the topic's most basic ideas first.
- Avoid problems the class already used in earlier sessions unless they target a misconception many students still have.
- For each problem, "reason" is ONE short sentence in English for the TEACHER explaining why it was chosen (e.g. which misconception it works on and how many students have it). The statement and descriptions may be in another language: always answer in English.`;

export function buildSelectionPrompt(
  input: SelectionInput,
  retryReason: string | null = null,
): { system: string; user: string } {
  const problems = input.problems.map(
    (p) =>
      `- ${p.id} [${p.type}, difficulty ${p.difficulty}] "${p.title}": ${p.statement.replace(/[\r\n]+/g, " ")} (targets: ${p.targetMisconceptions.join(", ") || "none"})`,
  );
  const memory = input.misconceptions.map(
    (m) =>
      `- ${m.code} (${m.concept}): ${m.description} → ${m.studentCount} of ${input.classSize} students`,
  );
  const noMemoryYet =
    input.classSize === 0
      ? "The class has no students yet."
      : input.misconceptions.every((m) => m.studentCount === 0)
        ? "No student has any of these misconceptions yet."
        : null;

  const user = [
    `## Topic: ${input.topicName}`,
    "",
    "## Problem bank (id [type, difficulty] title: statement (target misconceptions))",
    ...problems,
    "",
    "## Class memory (misconception: description → students who still have it)",
    ...(memory.length > 0 ? memory : ["(no data yet)"]),
    ...(noMemoryYet ? [noMemoryYet] : []),
    "",
    "## Problems already used in earlier sessions",
    input.previouslyUsed.length > 0 ? input.previouslyUsed.join(", ") : "(none)",
    ...(retryReason
      ? ["", `IMPORTANT: your previous choice was rejected (${retryReason}). Follow the rules.`]
      : []),
  ].join("\n");

  return { system: SYSTEM_PROMPT, user };
}

export class InvalidSelectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidSelectionError";
  }
}

/**
 * Validates the model's choice against the bank. Duplicates are dropped and
 * extra picks beyond MAX_PICKS are cut; it throws `InvalidSelectionError`
 * if fewer than MIN_PICKS remain (or fewer than the bank has, if the bank is
 * smaller), if a problem type the bank has ("blocks" or "explain") is not
 * picked at least once, or if a reason is empty. Result order = the order the model chose.
 */
export function parseSelection(
  output: SelectionAiOutput,
  problems: readonly BankProblem[],
): ProblemPickOutput {
  const byId = new Map(problems.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const picks: ProblemPickOutput["problems"] = [];

  for (const { problemId, reason } of output.problems) {
    if (!byId.has(problemId) || seen.has(problemId)) continue;
    seen.add(problemId);
    const text = reason.trim();
    if (text.length === 0) throw new InvalidSelectionError(`empty reason for ${problemId}`);
    // Cut by code points, so an emoji is never split into a lone surrogate.
    picks.push({ problemId, reason: Array.from(text).slice(0, MAX_REASON_LENGTH).join("") });
    if (picks.length === MAX_PICKS) break;
  }

  const required = Math.min(MIN_PICKS, problems.length);
  if (picks.length < required) {
    throw new InvalidSelectionError(`only ${picks.length} valid picks, need ${required}`);
  }
  // At least one problem of each type the bank has (team decision).
  for (const type of PROBLEM_TYPES) {
    const bankHasType = problems.some((p) => p.type === type);
    if (bankHasType && !picks.some((pick) => byId.get(pick.problemId)?.type === type)) {
      throw new InvalidSelectionError(`no ${type} problem picked`);
    }
  }

  return { problems: picks };
}
