import { compact, findLeakedFragment, leaksSolution } from "@/lib/ai/guard";
import type { ClassHintDraftOutput, ProblemType } from "@/lib/contracts";

/**
 * Pure part of the class-wide hint draft (POST /api/sessions/[id]/class-hints/draft):
 * the AI reads where the class fails on one problem and drafts ONE hint for
 * everybody. The teacher edits it and decides whether to send it; nothing is
 * stored here. The AI call is in `lib/ai/generate-class-hint.ts`.
 *
 * Students read the hint, so it is in English (AGENTS.md rule 11).
 */

/** Drafts aim shorter than the 400 the teacher may write: a nudge, not a lesson. */
export const MAX_DRAFT_LENGTH = 280;

export type ClassHintInput = {
  /** Who reads it: the whole class, or one student (a personal hint). */
  audience: "class" | "student";
  type: ProblemType;
  statement: string;
  /**
   * blocks: the reference solution (secret: only goes to the model and the
   * guard). explain: the code students explain (they already see it).
   */
  codeLines: readonly string[];
  /** explain only: the reference explanation per line (secret). */
  referenceExplanations: readonly string[];
  /** Class results per line, same order as `codeLines`. */
  lines: readonly { wrong: number; missing: number; partial: number; correct: number }[];
  attempted: number;
  /** Misconceptions diagnosed in the class on this topic, most common first. */
  misconceptions: readonly { code: string; description: string; studentCount: number }[];
  /** Hints the teacher already sent on this problem, oldest first. */
  previousHints: readonly string[];
};

const SYSTEM_PROMPT = `You are an experienced programming teacher helping a secondary-school class that is practising Python. Several students are stuck on the same problem. Draft ONE short hint the teacher can send to the whole class at once.

Rules:
- Write in English, in one or two short sentences (at most ${MAX_DRAFT_LENGTH} characters), addressed to the students as "you".
- Aim at the line most of the class gets wrong and at the concept behind it. A guiding question works best ("Which numbers does range(1, n) give you?").
- NEVER reveal the solution: no line of the reference solution, no corrected code, no exact value or expression to type, and never copy a reference explanation.
- Do not repeat a hint the teacher already sent: go one step further, still without the answer.
- Never name students or misconception codes.
- The statement and the misconception descriptions may be in Spanish: always answer in English.`;

export type ClassHintRetry = "leak" | "invalid";

const RETRY_NOTES: Record<ClassHintRetry, string> = {
  leak: "IMPORTANT: your previous draft revealed part of the answer, so it was discarded. Write a new one without any code, expression or explanation from the reference.",
  invalid: `IMPORTANT: your previous draft was empty or too long. Write one or two short sentences, at most ${MAX_DRAFT_LENGTH} characters.`,
};

const flat = (text: string) => text.replace(/[\r\n]+/g, " ");
const pct = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)}%` : "0%");

const STUDENT_NOTE = `This hint goes to ONE student, not the whole class: the results below are that student's own lines (1 = this line is wrong or missing for them). Write to them as "you", warmly, about their own mistake.`;

export function buildClassHintPrompt(input: ClassHintInput, retry: ClassHintRetry | null = null) {
  const lineLabel = input.type === "blocks" ? "Reference solution (secret)" : "Code the students explain";
  const parts = [
    "## Problem statement",
    input.statement,
    "",
    `## ${lineLabel} — index: line · class results (${input.attempted} students tried it)`,
    ...input.codeLines.map((line, i) => {
      const r = input.lines[i] ?? { wrong: 0, missing: 0, partial: 0, correct: 0 };
      const struggling = r.wrong + r.missing + r.partial;
      return `${i}: ${line} · ${pct(struggling, input.attempted)} struggling (${r.wrong} wrong, ${r.missing} missing, ${r.partial} partial)`;
    }),
  ];
  if (input.type === "explain" && input.referenceExplanations.length > 0) {
    parts.push("", "## Reference explanations (secret: never copy them)", ...input.referenceExplanations.map((e, i) => `${i}: ${flat(e)}`));
  }
  parts.push(
    "",
    "## Misconceptions seen in the class",
    input.misconceptions.length > 0
      ? input.misconceptions.map((m) => `- ${m.description} (${m.studentCount} students)`).join("\n")
      : "(none identified yet)",
    "",
    "## Hints the teacher already sent on this problem",
    input.previousHints.length > 0 ? input.previousHints.map((h) => `- ${flat(h)}`).join("\n") : "(none)",
  );
  if (retry) parts.push("", RETRY_NOTES[retry]);
  const system = input.audience === "student" ? `${SYSTEM_PROMPT}\n\n${STUDENT_NOTE}` : SYSTEM_PROMPT;
  return { system, user: parts.join("\n") };
}

export type ClassHintCheck = { ok: true; text: string } | { ok: false; reason: ClassHintRetry };

/**
 * Deterministic check of a draft before the teacher sees it:
 * - not empty, not too long;
 * - blocks: no line of the solution the class cannot already read in the
 *   statement, and no fragment of a line the class gets wrong or misses;
 * - explain: no reference explanation copied (the code itself is visible).
 */
export function checkClassHint(output: ClassHintDraftOutput, input: ClassHintInput): ClassHintCheck {
  const text = output.text.trim();
  if (text.length === 0 || text.length > MAX_DRAFT_LENGTH) return { ok: false, reason: "invalid" };

  if (input.type === "blocks") {
    const statement = compact(input.statement);
    const unseen = input.codeLines.filter((line) => !statement.includes(compact(line)));
    if (leaksSolution(text, unseen)) return { ok: false, reason: "leak" };
    const failing = input.codeLines.filter((_, i) => {
      const r = input.lines[i];
      return r !== undefined && r.wrong + r.missing + r.partial > 0;
    });
    if (findLeakedFragment(text, failing, input.statement) !== null) return { ok: false, reason: "leak" };
  } else {
    const haystack = compact(text);
    const copied = input.referenceExplanations.some((e) => {
      const needle = compact(e);
      return needle.length >= 20 && haystack.includes(needle);
    });
    if (copied) return { ok: false, reason: "leak" };
  }
  return { ok: true, text };
}
