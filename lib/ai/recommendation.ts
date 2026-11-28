import { z } from "zod";

import {
  RecommendationPayload,
  TOPIC_IDS,
  type HeatmapData,
  type ProblemType,
  type Topic,
  type TopicId,
} from "@/lib/contracts";

/**
 * Pure part of the recommendation (docs/PLAN.md, flow step 6 and
 * POST /api/sessions/[id]/recommendations): on the teacher's request, the AI
 * reads the live heatmap and the students' memory and proposes what to
 * reinforce, which bank exercises to set and which topic could come next,
 * each with its reason. It proposes; the teacher decides (step 7).
 * The AI call lives in `lib/ai/recommend.ts`.
 *
 * Privacy: only counts reach the model, never student names.
 */

const MAX_REINFORCE = 3;
const MAX_EXERCISES = 4;
const MAX_NEXT_TOPICS = 3;
const MAX_TEXT = 400;

/** A bank problem of any topic, as the recommender sees it. */
export type RecommendableProblem = {
  id: string;
  topicId: TopicId;
  type: ProblemType;
  title: string;
  difficulty: number;
  targetMisconceptions: readonly string[];
};

/** A catalog entry of any topic. */
export type CatalogMisconception = {
  code: string;
  topicId: TopicId;
  concept: string;
  description: string;
};

export type RecommendationInput = {
  /** Snapshot of GET /api/sessions/[id]/heatmap. */
  heatmap: HeatmapData;
  classSize: number;
  /**
   * Class memory across ALL topics: students of the class with each
   * misconception unresolved (`student_misconceptions.resolved = false`),
   * only codes with at least one student.
   */
  classMemory: readonly { code: string; studentCount: number }[];
  topics: readonly Topic[];
  /** Whole bank (all topics): exercises can be for the next class. */
  problems: readonly RecommendableProblem[];
  /** Whole catalog (all topics). */
  misconceptions: readonly CatalogMisconception[];
};

const ids = (values: readonly string[]) => values as [string, ...string[]];

/**
 * Structured Outputs schema: same shape as `RecommendationPayload`
 * (lib/contracts.ts) but with enums limited to the real catalog, bank and
 * topics, and without array bounds (they are enforced in `parseRecommendation`).
 */
export function buildRecommendationSchema(input: RecommendationInput) {
  // Only misconceptions detected in the class can be reinforced. An enum
  // cannot be empty, so with nothing detected it falls back to the catalog
  // (those picks are dropped by `parseRecommendation`).
  const detected = input.heatmap.misconceptions.map((m) => m.code);
  const reinforceCodes = detected.length > 0 ? detected : input.misconceptions.map((m) => m.code);
  return z.object({
    summary: z.string(),
    reinforce: z.array(
      z.object({
        misconceptionCode: z.enum(ids(reinforceCodes)),
        why: z.string(),
      }),
    ),
    exercises: z.array(
      z.object({ problemId: z.enum(ids(input.problems.map((p) => p.id))), why: z.string() }),
    ),
    nextTopics: z.array(z.object({ topicId: z.enum(TOPIC_IDS), why: z.string() })),
  });
}
export type RecommendationAiOutput = z.infer<ReturnType<typeof buildRecommendationSchema>>;

const SYSTEM_PROMPT = `You help a programming teacher read their class after a live practice session for beginners. You get the class heatmap (which solution lines the students got right or wrong), the misconceptions detected and the problem bank.

Your job is to give the teacher a reading of the class and options with reasons. You do NOT decide: the teacher chooses. Never phrase anything as an order.

Return:
- "summary": one or two sentences that read the class (what most students struggle with, what went well). Mention numbers.
- "reinforce": up to ${MAX_REINFORCE} misconceptions worth working on, most widespread first, each with "why" (how many students, on which lines). Only misconceptions present in the data.
- "exercises": up to ${MAX_EXERCISES} bank problems that target those misconceptions, each with "why". Prefer problems the class has not done in this session.
- "nextTopics": 1 to ${MAX_NEXT_TOPICS} options for the next class, each with "why". Staying on the same topic to reinforce it is a valid option.
- Everything in English, short, concrete and based only on the data given. If there is little data, say so in the summary.`;

function heatmapLines(heatmap: HeatmapData): string[] {
  return heatmap.problems.flatMap((problem) => [
    `### ${problem.id} [${problem.type}] "${problem.title}": ${problem.attempted} attempted, ${problem.solved} solved`,
    ...problem.lines.map(
      (line) =>
        `${line.index}: ${line.text.replace(/[\r\n]+/g, " ")} → correct ${line.correct}, wrong ${line.wrong}, missing ${line.missing}, partial ${line.partial}`,
    ),
  ]);
}

export function buildRecommendationPrompt(
  input: RecommendationInput,
  retryReason: string | null = null,
): { system: string; user: string } {
  const { heatmap } = input;
  const inSession = new Set(heatmap.problems.map((p) => p.id));
  const catalog = new Map(input.misconceptions.map((m) => [m.code, m]));
  const memory = input.classMemory
    .filter((m) => m.studentCount > 0)
    .map((m) => {
      const entry = catalog.get(m.code);
      return `- ${m.code} [${entry?.topicId ?? "?"}] (${entry?.concept ?? "?"}) → ${m.studentCount} of ${input.classSize} students`;
    });

  const misconceptions = heatmap.misconceptions.map((m) => {
    const before = m.students.filter((s) => s.seenBefore).length;
    return `- ${m.code} (${m.concept}): ${m.description} → ${m.students.length} students (${before} already had it before this session)`;
  });

  const user = [
    `## Session topic: ${heatmap.session.topic.name} (${heatmap.session.topic.id})`,
    `Class size: ${input.classSize}. Students who answered in this session: ${heatmap.activeStudents}. Stuck: ${heatmap.stuck.length}. Ahead: ${heatmap.ahead.length}.`,
    "",
    "## Heatmap (per problem; per solution or code line)",
    ...(heatmap.problems.length > 0 ? heatmapLines(heatmap) : ["(no problems)"]),
    "",
    "## Misconceptions detected in this session",
    ...(misconceptions.length > 0 ? misconceptions : ["(none detected)"]),
    "",
    "## Class memory, all topics (unresolved misconceptions from earlier work)",
    ...(memory.length > 0 ? memory : ["(none)"]),
    "",
    "## Problem bank (id [topic, type, difficulty] title (targets))",
    ...input.problems.map(
      (p) =>
        `- ${p.id} [${p.topicId}, ${p.type}, ${p.difficulty}] "${p.title}" (targets: ${p.targetMisconceptions.join(", ") || "none"})${inSession.has(p.id) ? " (done in this session)" : ""}`,
    ),
    "",
    "## Topics (in teaching order)",
    ...[...input.topics]
      .sort((a, b) => a.position - b.position)
      .map((t) => `- ${t.id}: ${t.name} (position ${t.position})`),
    ...(retryReason
      ? ["", `IMPORTANT: your previous answer was rejected (${retryReason}). Follow the rules.`]
      : []),
  ].join("\n");

  return { system: SYSTEM_PROMPT, user };
}

export class InvalidRecommendationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidRecommendationError";
  }
}

function text(value: string, what: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) throw new InvalidRecommendationError(`empty ${what}`);
  // Cut by code points, so an emoji is never split into a lone surrogate.
  return Array.from(trimmed).slice(0, MAX_TEXT).join("");
}

function uniqueBy<T>(items: readonly T[], key: (item: T) => string, max: number): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const k = key(item);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(item);
    if (out.length === max) break;
  }
  return out;
}

/**
 * Validates the model output and turns it into the API payload:
 * - `studentCount` is NOT taken from the model: it is the real count from
 *   the heatmap;
 * - only misconceptions detected in the session can be reinforced (others
 *   are dropped);
 * - duplicates are dropped and lists are cut to the contract limits;
 * - at least one next-topic option and non-empty texts are required.
 * Throws `InvalidRecommendationError` otherwise.
 */
export function parseRecommendation(
  output: RecommendationAiOutput,
  input: RecommendationInput,
): RecommendationPayload {
  const counts = new Map(input.heatmap.misconceptions.map((m) => [m.code, m.students.length]));

  const reinforce = uniqueBy(
    output.reinforce.filter((r) => counts.has(r.misconceptionCode)),
    (r) => r.misconceptionCode,
    MAX_REINFORCE,
  ).map((r) => ({
    misconceptionCode: r.misconceptionCode,
    studentCount: counts.get(r.misconceptionCode) as number,
    why: text(r.why, "reinforce reason"),
  }));

  const exercises = uniqueBy(output.exercises, (e) => e.problemId, MAX_EXERCISES).map((e) => ({
    problemId: e.problemId,
    why: text(e.why, "exercise reason"),
  }));

  const nextTopics = uniqueBy(output.nextTopics, (t) => t.topicId, MAX_NEXT_TOPICS).map((t) => ({
    topicId: t.topicId,
    why: text(t.why, "topic reason"),
  }));
  if (nextTopics.length === 0) throw new InvalidRecommendationError("no next topic");

  // Final check against the API contract.
  const payload = RecommendationPayload.safeParse({
    summary: text(output.summary, "summary"),
    reinforce,
    exercises,
    nextTopics,
  });
  if (!payload.success) throw new InvalidRecommendationError(payload.error.message);
  return payload.data;
}
