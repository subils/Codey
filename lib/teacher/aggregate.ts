/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import type {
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

/** Lightest and strongest heat tint (DESIGN.md: 8 % to 70 %). */
export const HEAT_MIN_MIX = 8;
export const HEAT_MAX_MIX = 70;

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

/** Percentage (8–70) of heat colour mixed into the surface for a share. */
export function heatMix(share: number): number {
  const clamped = Math.min(1, Math.max(0, share));
  return Math.round(HEAT_MIN_MIX + clamped * (HEAT_MAX_MIX - HEAT_MIN_MIX));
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
      return { tone: "wrong", share: 0.75 };
    case "partial":
      return { tone: "wrong", share: 0.3 };
    case "correct":
      return { tone: "right", share: 0.45 };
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
