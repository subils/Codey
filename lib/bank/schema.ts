import { z } from "zod";

/**
 * Format of the prepared problem bank: one JSON file per topic in
 * `supabase/bank/<topic>.json`. Validated by `npm run bank:check` and turned
 * into seed SQL later. Field names are camelCase; the DB uses snake_case.
 */

export const TOPIC_IDS = ["variables", "conditionals", "loops"] as const;
export const TopicId = z.enum(TOPIC_IDS);
export type TopicId = z.infer<typeof TopicId>;

const nonEmpty = z.string().trim().min(1);

/** A Python line: no tabs, indentation in multiples of 4 spaces. */
const pythonLine = z
  .string()
  .min(1)
  .refine((line) => !line.includes("\t"), "Usa espacios, no tabuladores")
  .refine(
    (line) => (line.length - line.trimStart().length) % 4 === 0,
    "La sangría debe ser múltiplo de 4 espacios",
  )
  .refine((line) => line.trim().length > 0, "Línea vacía");

export const Misconception = z.object({
  code: z.string().regex(/^[a-z][a-z0-9_]*$/, "snake_case, p. ej. range_end_inclusive"),
  concept: nonEmpty,
  description: nonEmpty,
});

const problemBase = {
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "kebab-case, p. ej. loops-sum-to-n"),
  title: nonEmpty,
  /** Natural-language statement shown to the student. */
  statement: nonEmpty,
  difficulty: z.number().int().min(1).max(3),
  /** Codes from this topic's catalog that the problem exercises. */
  targetMisconceptions: z.array(z.string()).min(1),
  /** Where the problem was taken from and adapted. Optional, teacher-facing only. */
  source: z.object({ name: nonEmpty, url: z.url() }).optional(),
};

export const BlocksProblem = z.object({
  ...problemBase,
  type: z.literal("blocks"),
  /** Reference solution, one Python line per entry. Never sent to students. */
  solutionLines: z.array(pythonLine).min(1),
});

export const ExplainProblem = z
  .object({
    ...problemBase,
    type: z.literal("explain"),
    /** The algorithm the student explains, one line per entry. */
    codeLines: z.array(pythonLine).min(1),
    /** Correct explanation of each line. Never sent to students. */
    referenceExplanations: z.array(nonEmpty).min(1),
  })
  .refine((p) => p.codeLines.length === p.referenceExplanations.length, {
    message: "codeLines y referenceExplanations deben tener la misma longitud",
    path: ["referenceExplanations"],
  });

export const Problem = z.union([BlocksProblem, ExplainProblem]);
export type Problem = z.infer<typeof Problem>;

export const BankFile = z.object({
  topic: TopicId,
  misconceptions: z.array(Misconception).min(1),
  problems: z.array(Problem).min(1),
});
export type BankFile = z.infer<typeof BankFile>;

/** Target counts per topic (docs/PLAN.md). Deviations are warnings. */
export const TARGET_PER_TOPIC = { blocks: 4, explain: 2, misconceptions: 6 } as const;
