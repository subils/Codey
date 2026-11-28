/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import type {
  ClassHint,
  ClassStudent,
  HeatmapData,
  HeatmapLine,
  HeatmapProblem,
  HeatStatus,
  SessionProblem,
  StudentProblemProgress,
  StudentRef,
  StudentState,
  Topic,
  TopicId,
} from "@/lib/contracts";

/*
 * Pure reads of the heatmap snapshot for the teacher screens. No React, no
 * fetch: every screen derives what it shows from the one HeatmapData the
 * provider polls, so Students, Topics and Overall performance always agree.
 */

// ---------------------------------------------------------------------------
// Heat of one line
// ---------------------------------------------------------------------------

/**
 * Lightest and strongest heat tint (DESIGN.md "Mapa de calor": 14 % to the
 * full colour). A line everybody gets right is the full, vivid green; ink
 * text keeps 4.5:1 or more on every step (5.9:1 on full green, 5.8:1 on full
 * tomato).
 */
export const HEAT_MIN_MIX = 14;
export const HEAT_MAX_MIX = 100;
/** Below 1 it lifts the low and middle shares, so a third of the class already reads clearly. */
const HEAT_CURVE = 0.8;

export type HeatTone = "wrong" | "right" | "none";

/** A line of a problem as the class sees it. */
export type ClassLineHeat = {
  index: number;
  text: string;
  tone: HeatTone;
  /** Share (0–1) of the students with an answer on this line behind the tone (missing counts as an answer). */
  share: number;
  /** Students whose latest status on the line is wrong or partial. */
  struggling: StudentRef[];
  missing: number;
  tried: number;
};

/** Percentage (14–100) of heat colour mixed into the surface for a share. */
export function heatMix(share: number): number {
  const clamped = Math.min(1, Math.max(0, share));
  return Math.round(HEAT_MIN_MIX + Math.pow(clamped, HEAT_CURVE) * (HEAT_MAX_MIX - HEAT_MIN_MIX));
}

/**
 * Class heat of one line: tomato with the share of students who got it wrong
 * (or partly wrong) when anyone did; otherwise green with the share who got
 * it right. Missing lines are counted apart and never coloured.
 */
export function classLineHeat(line: HeatmapLine): ClassLineHeat {
  const tried = line.correct + line.wrong + line.missing + line.partial;
  const strugglingCount = line.wrong + line.partial;
  const base = { index: line.index, text: line.text, struggling: line.struggling, missing: line.missing, tried };
  if (tried === 0) return { ...base, tone: "none", share: 0 };
  if (strugglingCount > 0) return { ...base, tone: "wrong", share: strugglingCount / tried };
  if (line.correct > 0) return { ...base, tone: "right", share: line.correct / tried };
  return { ...base, tone: "none", share: 0 };
}

/** Class heat of every line of a problem. */
export function problemAverage(problem: HeatmapProblem): ClassLineHeat[] {
  return problem.lines.map(classLineHeat);
}

/** The line most students get wrong, or null when nobody struggles. */
export function hardestLine(problem: HeatmapProblem): ClassLineHeat | null {
  const lines = problemAverage(problem).filter((l) => l.tone === "wrong");
  if (lines.length === 0) return null;
  return lines.reduce((worst, l) => (l.struggling.length > worst.struggling.length ? l : worst));
}

/** Tone and fixed strength of one student's status on a line. */
export function studentLineHeat(status: HeatStatus | null): { tone: HeatTone; share: number } {
  switch (status) {
    case "wrong":
      return { tone: "wrong", share: 1 };
    case "partial":
      return { tone: "wrong", share: 0.35 };
    case "correct":
      return { tone: "right", share: 1 };
    default:
      return { tone: "none", share: 0 };
  }
}

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------

/** Order of the student list: who needs the teacher first, not started last. */
export const STATE_ORDER: readonly StudentState[] = ["stuck", "working", "ahead", "solved", "not_started"];

/** Students who have answered first (stuck on top), then the rest, by name. */
export function sortStudents(students: readonly ClassStudent[]): ClassStudent[] {
  return [...students].sort(
    (a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state) || a.name.localeCompare(b.name),
  );
}

export function stateCounts(students: readonly ClassStudent[]): Record<StudentState, number> {
  const counts: Record<StudentState, number> = { not_started: 0, working: 0, stuck: 0, ahead: 0, solved: 0 };
  for (const student of students) counts[student.state] += 1;
  return counts;
}

export type StudentProblemView = {
  problem: HeatmapProblem;
  progress: StudentProblemProgress;
};

export type StudentView = {
  student: ClassStudent;
  /** Problems the student has tried, in session order. */
  attempted: StudentProblemView[];
  /** Session problems the student has not tried yet. */
  notAttempted: HeatmapProblem[];
  solvedCount: number;
};

/** One student's problems in the session, or null if the id is unknown. */
export function studentView(heatmap: HeatmapData, studentId: string): StudentView | null {
  const student = heatmap.students.find((s) => s.id === studentId);
  if (!student) return null;
  const progressById = new Map(student.problems.map((p) => [p.problemId, p]));
  const attempted: StudentProblemView[] = [];
  const notAttempted: HeatmapProblem[] = [];
  for (const problem of sortByPosition(heatmap.problems)) {
    const progress = progressById.get(problem.id);
    if (progress?.attempted) attempted.push({ problem, progress });
    else notAttempted.push(problem);
  }
  return { student, attempted, notAttempted, solvedCount: attempted.filter((v) => v.progress.solved).length };
}

export type ProblemStudent = {
  student: ClassStudent;
  progress: StudentProblemProgress;
};

/** Students who tried a problem: stuck first, then unsolved, then solved. */
export function studentsOfProblem(heatmap: HeatmapData, problemId: string): ProblemStudent[] {
  const rows: ProblemStudent[] = [];
  for (const student of heatmap.students) {
    const progress = student.problems.find((p) => p.problemId === problemId);
    if (progress?.attempted) rows.push({ student, progress });
  }
  const rank = (row: ProblemStudent) => (row.progress.solved ? 2 : row.student.state === "stuck" ? 0 : 1);
  return rows.sort((a, b) => rank(a) - rank(b) || a.student.name.localeCompare(b.student.name));
}

// ---------------------------------------------------------------------------
// Problems and topics
// ---------------------------------------------------------------------------

export function sortByPosition<T extends Pick<SessionProblem, "position">>(problems: readonly T[]): T[] {
  return [...problems].sort((a, b) => a.position - b.position);
}

export function findProblem(heatmap: HeatmapData, problemId: string): HeatmapProblem | null {
  return heatmap.problems.find((p) => p.id === problemId) ?? null;
}

export type TopicSummary = {
  topicId: TopicId;
  problems: HeatmapProblem[];
  /** Students who tried at least one problem of the topic. */
  attempted: number;
  /** Share (0–1) of tries on the topic's problems that ended solved. */
  solvedShare: number;
};

/** The session's problems of one topic, with an average for the topic. */
export function topicAverage(heatmap: HeatmapData, topicId: TopicId): TopicSummary {
  const problems = sortByPosition(heatmap.problems.filter((p) => p.topicId === topicId));
  const ids = new Set(problems.map((p) => p.id));
  const attempted = heatmap.students.filter((s) => s.problems.some((p) => ids.has(p.problemId) && p.attempted)).length;
  const tries = problems.reduce((sum, p) => sum + p.attempted, 0);
  const solved = problems.reduce((sum, p) => sum + p.solved, 0);
  return { topicId, problems, attempted, solvedShare: tries === 0 ? 0 : solved / tries };
}

/**
 * Topic the class worked on before the current one, read from the order of
 * the session's problems: the most recently introduced topic that is not the
 * current one. null when the session only has the current topic.
 */
export function previousTopic(problems: readonly SessionProblem[], currentTopicId: TopicId): TopicId | null {
  const order: TopicId[] = [];
  for (const problem of sortByPosition(problems)) {
    if (!order.includes(problem.topicId)) order.push(problem.topicId);
  }
  const others = order.filter((id) => id !== currentTopicId);
  return others.length > 0 ? others[others.length - 1] : null;
}

export function hasProblemsOfTopic(problems: readonly SessionProblem[], topicId: TopicId): boolean {
  return problems.some((p) => p.topicId === topicId);
}

// ---------------------------------------------------------------------------
// Recommendation
// ---------------------------------------------------------------------------

export type Verdict = "stay" | "advance" | "review";

/**
 * Stay, advance or review: compares the recommended topic with the current one
 * by their position in the course. null when a topic is unknown.
 */
export function topicVerdict(
  currentTopicId: TopicId,
  recommendedTopicId: TopicId,
  topics: readonly Topic[],
): Verdict | null {
  const current = topics.find((t) => t.id === currentTopicId);
  const recommended = topics.find((t) => t.id === recommendedTopicId);
  if (!current || !recommended) return null;
  if (recommended.position === current.position) return "stay";
  return recommended.position > current.position ? "advance" : "review";
}

// ---------------------------------------------------------------------------
// Hints the teacher sent
// ---------------------------------------------------------------------------

/**
 * Hints of the session filtered by problem and/or audience, newest first (as
 * the API sends them). `studentId: null` keeps only class-wide hints; a
 * student id keeps that student's personal hints.
 */
export function hintsFor(
  hints: readonly ClassHint[],
  filter: { problemId?: string; studentId?: string | null } = {},
): ClassHint[] {
  return hints.filter(
    (h) =>
      (filter.problemId === undefined || h.problemId === filter.problemId) &&
      (filter.studentId === undefined || h.studentId === filter.studentId),
  );
}

export function hintCounts(hints: readonly ClassHint[]): { classWide: number; personal: number } {
  const personal = hints.filter((h) => h.studentId !== null).length;
  return { classWide: hints.length - personal, personal };
}

// ---------------------------------------------------------------------------
// Readable names for what the AI returns
// ---------------------------------------------------------------------------

/** "if_body_indentation" → "If body indentation"; "range" → "Range". */
export function humanizeCode(code: string): string {
  const words = code.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const TOPIC_PREFIX = /^(variables|conditionals|loops)-/;
const PROBLEM_ID = /`?\b(?:variables|conditionals|loops)-[a-z0-9]+(?:-[a-z0-9]+)*\b`?/g;

type Titled = Pick<SessionProblem, "id" | "title">;

/**
 * A problem title for an id. Uses the session's title when the problem is in
 * it; otherwise turns the bank id into words ("variables-explain-distance" →
 * "Distance"), never the raw id.
 */
export function problemTitleFor(problemId: string, problems: readonly Titled[]): string {
  const known = problems.find((p) => p.id === problemId);
  if (known) return known.title;
  return humanizeCode(problemId.replace(TOPIC_PREFIX, "").replace(/^explain-/, "")) || "A problem from the bank";
}

/** Bank ids of explain problems carry "explain" (the type is only known for session problems). */
export function looksLikeExplain(problemId: string): boolean {
  return /(^|-)explain(-|$)/.test(problemId);
}

/**
 * Replaces the identifiers the AI may leak into its prose (misconception
 * codes such as range_end_inclusive, problem ids such as loops-sum-to-n)
 * with words the teacher reads. Only known codes and the bank's id pattern
 * are replaced, so Python in the text (total = 0) stays as it is.
 */
export function readableText(
  text: string,
  names: { codes: ReadonlyMap<string, string>; problems: readonly Titled[] },
): string {
  let out = text;
  for (const [code, label] of names.codes) {
    out = out.split(`\`${code}\``).join(label).replace(new RegExp(`\\b${escapeRegExp(code)}\\b`, "g"), label);
  }
  return out.replace(PROBLEM_ID, (id) => `“${problemTitleFor(id.replace(/`/g, ""), names.problems)}”`);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
