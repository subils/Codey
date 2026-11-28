import { compact, leaksSolution } from "@/lib/ai/guard";
import { codeHash, normalizeProgram } from "@/lib/ai/normalize";
import type { AwardKind, BlockStatus, ExplanationRating, ProblemType, TopicId } from "@/lib/contracts";
import { WRAPPED_MAX_BLOOPERS } from "@/lib/contracts";

/*
 * Wrapped, deterministic part: EVERY number of the Wrapped comes from here
 * (AGENTS.md rule 7: the AI only writes texts around them). Pure: no I/O, no
 * clock, so it is tested with plain objects (compute.test.ts). The loader
 * (lib/wrapped/load.ts) turns database rows into `WrappedInput`.
 */

// ------------------------------------------------------------------- input

export type WrappedProblem = {
  id: string;
  title: string;
  type: ProblemType;
  topicId: TopicId;
  statement: string;
  /** blocks only (server-side: used by the anti-solution checks, never sent). */
  solutionLines: readonly string[];
  position: number;
};

export type WrappedEvaluation = {
  id: string;
  studentId: string;
  problemId: string;
  createdAt: string;
  solved: boolean;
  /** blocks: the evaluated lines (with a block behind them); explain: empty. */
  lines: readonly { text: string; blockId: string }[];
  /** blocks: one status per evaluated line; explain: null. */
  blockStatuses: readonly BlockStatus[] | null;
  /** explain: one rating per code line; blocks: null. */
  ratings: readonly ExplanationRating[] | null;
};

export type WrappedInput = {
  session: { createdAt: string; closedAt: string };
  problems: readonly WrappedProblem[];
  /** Every student of the class (only those who answered take part). */
  students: readonly { id: string; name: string; simulated: boolean }[];
  /** Every evaluation of the session, any order. */
  evaluations: readonly WrappedEvaluation[];
  progress: readonly { studentId: string; problemId: string; solved: boolean; hintsShown: number }[];
  /** Hints the teacher sent to one student (class-wide hints do not count). */
  personalHints: readonly { studentId: string; problemId: string }[];
  /** Misconceptions diagnosed in this session's evaluations. */
  diagnoses: readonly { studentId: string; code: string }[];
  catalog: readonly { code: string; concept: string; description: string; topicId: TopicId }[];
};

// ------------------------------------------------------------------ output

export type StackComparison = { meters: number; comparedTo: string; taller: boolean };

export type BlooperCandidate = {
  /** Stable id for the AI ("b1"…), in ranking order of the deterministic score. */
  id: string;
  evaluationId: string;
  problemId: string;
  lines: string[];
};

export type TelepathyFact = {
  problemId: string;
  a: string;
  b: string;
  at: string;
  gapSeconds: number;
  others: number;
  silhouette: { indent: number; length: number }[];
  lineCount: number;
};

export type AwardFact = { kind: AwardKind; studentId: string; detail: string };

export type StudentStats = {
  studentId: string;
  /** Problems with at least one evaluation. */
  attempted: number;
  solved: number;
  /** Solved without ever being marked wrong on that problem. */
  cleanSolves: number;
  checks: number;
  blocks: number;
  hints: number;
  explainSolved: number;
  /** Minutes between their first and last answer. */
  minutesActive: number;
  /** Topic of most of their answers. */
  mainTopic: TopicId;
};

export type WrappedFacts = {
  /** Students who answered at least once, sorted by name. */
  participants: { id: string; name: string }[];
  simulated: boolean;
  /** Topics of the session, in problem order. */
  topics: TopicId[];
  numbers: {
    minutes: number;
    attempts: number;
    blocks: number;
    notYet: number;
    solved: number;
    stack: StackComparison;
  };
  kryptonite: {
    code: string;
    concept: string;
    description: string;
    topicId: TopicId;
    studentCount: number;
  } | null;
  bloopers: BlooperCandidate[];
  telepathy: TelepathyFact | null;
  awards: AwardFact[];
  stats: StudentStats[];
  superpower: {
    topicId: TopicId;
    accuracyPct: number;
    linesChecked: number;
    bestProblem: { problemId: string; solved: number; attempted: number } | null;
  } | null;
};

// --------------------------------------------------------------- constants

/** Toy bricks of 1 cm: the stack of every block the class placed. */
export const BRICK_METERS = 0.01;
/** Fixed table of heights (never the AI): the tallest one the stack beats. */
export const HEIGHTS: readonly { meters: number; label: string }[] = [
  { meters: 0.3, label: "a school ruler" },
  { meters: 0.75, label: "a classroom desk" },
  { meters: 1.75, label: "your teacher" },
  { meters: 2.1, label: "the classroom door" },
  { meters: 3.05, label: "a basketball hoop" },
  { meters: 5.5, label: "a giraffe" },
  { meters: 12, label: "the school" },
  { meters: 46, label: "the Statue of Liberty" },
];

/** Two students who built the same wrong program within this window. */
export const TELEPATHY_WINDOW_SECONDS = 10 * 60;
/** Programs shorter than this are too common to be telepathy. */
export const TELEPATHY_MIN_LINES = 3;
/** "Last-Second Hero": solved in the final minutes of the session's activity. */
export const LAST_SECOND_WINDOW_SECONDS = 2 * 60;
/** "Never Gives Up": at least this many checks on a problem they then solved. */
export const NEVER_GIVES_UP_MIN_CHECKS = 4;
/** "Comeback Kid": at least this many misses in a row, then solved with no hints. */
export const COMEBACK_MIN_STREAK = 2;
/** A misconception is the class's kryptonite only if it hit this many students. */
export const KRYPTONITE_MIN_STUDENTS = 2;
const BLOOPER_MIN_LINES = 2;
const BLOOPER_MAX_LINES = 12;
const BLOOPER_MAX_LINE_LENGTH = 60;
const SUPERPOWER_MIN_LINES = 5;

// ----------------------------------------------------------------- helpers

const time = (iso: string) => new Date(iso).getTime();

/** "48 s", "1:12", "12:05". */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60) return `${total} s`;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function compareStack(blocks: number): StackComparison {
  const meters = Math.round(blocks * BRICK_METERS * 100) / 100;
  const beaten = [...HEIGHTS].reverse().find((h) => meters > h.meters);
  return beaten
    ? { meters, comparedTo: beaten.label, taller: true }
    : { meters, comparedTo: HEIGHTS[0].label, taller: false };
}

/** Something on this evaluation was marked wrong (a block, or a line not right). */
export function isNotYet(evaluation: WrappedEvaluation): boolean {
  if (evaluation.solved) return false;
  if (evaluation.blockStatuses) return evaluation.blockStatuses.includes("incorrect");
  if (evaluation.ratings) return evaluation.ratings.some((r) => r !== "correct");
  return false;
}

/** Solution lines a student cannot already read in the statement. */
function unseenSolution(problem: WrappedProblem): string[] {
  const statement = compact(problem.statement);
  return problem.solutionLines.filter((line) => !statement.includes(compact(line)));
}

/** True when `text` shows a line of any session problem's solution (rule 6). */
export function revealsAnySolution(text: string, problems: readonly WrappedProblem[]): boolean {
  return problems.some((p) => p.type === "blocks" && leaksSolution(text, unseenSolution(p)));
}

/** Names (and first names of 3+ letters) of the class, lowercase. */
function nameTokens(students: WrappedInput["students"]): string[] {
  const tokens = new Set<string>();
  for (const { name } of students) {
    const full = name.trim().toLowerCase();
    if (full.length >= 3) tokens.add(full);
    const first = full.split(/\s+/)[0];
    if (first && first.length >= 3) tokens.add(first);
  }
  return [...tokens];
}

const STRING_LITERAL = /(['"])((?:\\.|(?!\1).)*)\1/g;

/** The program writes a classmate's name in a string: it could identify someone. */
function mentionsAName(lines: readonly string[], tokens: readonly string[]): boolean {
  for (const line of lines) {
    for (const match of line.matchAll(STRING_LITERAL)) {
      const content = match[2].toLowerCase();
      if (tokens.some((t) => content.includes(t))) return true;
    }
  }
  return false;
}

function silhouette(lines: readonly string[]): { indent: number; length: number }[] {
  return normalizeProgram(lines).map((line) => {
    const body = line.trimStart();
    return { indent: (line.length - body.length) / 4, length: body.length };
  });
}

// ------------------------------------------------------------------ compute

export function computeWrapped(input: WrappedInput): WrappedFacts {
  const problems = new Map(input.problems.map((p) => [p.id, p]));
  const evaluations = input.evaluations
    .filter((e) => problems.has(e.problemId))
    .toSorted((a, b) => time(a.createdAt) - time(b.createdAt) || a.id.localeCompare(b.id));

  const byStudent = new Map<string, WrappedEvaluation[]>();
  for (const e of evaluations) byStudent.set(e.studentId, [...(byStudent.get(e.studentId) ?? []), e]);

  const participants = input.students
    .filter((s) => byStudent.has(s.id))
    .map((s) => ({ id: s.id, name: s.name }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
  const simulated =
    participants.length > 0 && participants.every((p) => input.students.find((s) => s.id === p.id)?.simulated);

  const topics = [...new Set(input.problems.toSorted((a, b) => a.position - b.position).map((p) => p.topicId))];

  // --- activity window
  const start = time(input.session.createdAt);
  const lastAnswer = evaluations.length > 0 ? time(evaluations[evaluations.length - 1].createdAt) : null;
  const end = lastAnswer ?? time(input.session.closedAt);

  // --- per (student, problem) history
  type Track = { evals: WrappedEvaluation[]; solvedAt: number | null };
  const tracks = new Map<string, Track>();
  const key = (studentId: string, problemId: string) => `${studentId}|${problemId}`;
  for (const e of evaluations) {
    const k = key(e.studentId, e.problemId);
    const track = tracks.get(k) ?? { evals: [], solvedAt: null };
    if (track.solvedAt === null) {
      track.evals.push(e);
      if (e.solved) track.solvedAt = time(e.createdAt);
    }
    tracks.set(k, track);
  }
  const progress = new Map(input.progress.map((p) => [key(p.studentId, p.problemId), p]));
  const personal = new Set(input.personalHints.map((h) => key(h.studentId, h.problemId)));
  const hintsOn = (studentId: string, problemId: string) =>
    (progress.get(key(studentId, problemId))?.hintsShown ?? 0) + (personal.has(key(studentId, problemId)) ? 1 : 0);
  const solvedOn = (studentId: string, problemId: string) =>
    progress.get(key(studentId, problemId))?.solved === true || tracks.get(key(studentId, problemId))?.solvedAt != null;

  // --- numbers
  const blockIds = new Set<string>();
  for (const e of evaluations) for (const line of e.lines) blockIds.add(`${e.studentId}|${line.blockId}`);
  let solvedTotal = 0;
  for (const p of participants) for (const problem of input.problems) if (solvedOn(p.id, problem.id)) solvedTotal++;
  const numbers = {
    minutes: Math.max(1, Math.round((end - start) / 60_000)),
    attempts: evaluations.length,
    blocks: blockIds.size,
    notYet: evaluations.filter(isNotYet).length,
    solved: solvedTotal,
    stack: compareStack(blockIds.size),
  };

  // --- kryptonite: the misconception that hit the most students
  const studentsByCode = new Map<string, Set<string>>();
  for (const d of input.diagnoses) {
    studentsByCode.set(d.code, (studentsByCode.get(d.code) ?? new Set()).add(d.studentId));
  }
  const topCode = [...studentsByCode.entries()]
    .filter(([code]) => input.catalog.some((m) => m.code === code))
    .toSorted(([a, sa], [b, sb]) => sb.size - sa.size || a.localeCompare(b))[0];
  const topEntry = topCode ? input.catalog.find((m) => m.code === topCode[0]) : undefined;
  const kryptonite =
    topCode && topEntry && topCode[1].size >= KRYPTONITE_MIN_STUDENTS
      ? { code: topEntry.code, concept: topEntry.concept, description: topEntry.description, topicId: topEntry.topicId, studentCount: topCode[1].size }
      : null;

  // --- bloopers: wrong programs that show no line of any solution
  const tokens = nameTokens(input.students);
  const seenHashes = new Set<string>();
  const blooperPool: (BlooperCandidate & { score: number; studentId: string; at: number })[] = [];
  for (const e of evaluations) {
    if (!e.blockStatuses || e.solved || !e.blockStatuses.includes("incorrect")) continue;
    const lines = e.lines.map((l) => l.text);
    if (lines.length < BLOOPER_MIN_LINES || lines.length > BLOOPER_MAX_LINES) continue;
    if (lines.some((l) => l.length > BLOOPER_MAX_LINE_LENGTH)) continue;
    const hash = `${e.problemId}|${codeHash(lines)}`;
    if (seenHashes.has(hash)) continue;
    seenHashes.add(hash);
    if (revealsAnySolution(lines.join("\n"), input.problems)) continue;
    if (mentionsAName(lines, tokens)) continue;
    const odd = e.blockStatuses.filter((s) => s !== "ok").length;
    blooperPool.push({ id: "", evaluationId: e.id, problemId: e.problemId, lines, score: odd * 10 + lines.length, studentId: e.studentId, at: time(e.createdAt) });
  }
  // Best first, at most one per student, so swapping shows someone else.
  const usedStudents = new Set<string>();
  const bloopers = blooperPool
    .toSorted((a, b) => b.score - a.score || a.at - b.at || a.evaluationId.localeCompare(b.evaluationId))
    .filter((c) => (usedStudents.has(c.studentId) ? false : (usedStudents.add(c.studentId), true)))
    .slice(0, WRAPPED_MAX_BLOOPERS)
    .map((c, i) => ({ id: `b${i + 1}`, evaluationId: c.evaluationId, problemId: c.problemId, lines: c.lines }));

  // --- telepathy: the same wrong program, built separately, minutes apart
  const builds = new Map<string, { studentId: string; at: number; lines: string[] }[]>();
  for (const e of evaluations) {
    if (!e.blockStatuses || !isNotYet(e) || e.lines.length < TELEPATHY_MIN_LINES) continue;
    const lines = e.lines.map((l) => l.text);
    const k = `${e.problemId}|${codeHash(lines)}`;
    const list = builds.get(k) ?? [];
    // First time each student built it.
    if (!list.some((b) => b.studentId === e.studentId)) list.push({ studentId: e.studentId, at: time(e.createdAt), lines });
    builds.set(k, list);
  }
  let telepathy: TelepathyFact | null = null;
  let telepathyRank: [number, number, number] | null = null;
  for (const [k, list] of builds) {
    if (list.length < 2) continue;
    const sorted = list.toSorted((a, b) => a.at - b.at || a.studentId.localeCompare(b.studentId));
    for (let i = 1; i < sorted.length; i++) {
      const gap = (sorted[i].at - sorted[i - 1].at) / 1000;
      if (gap > TELEPATHY_WINDOW_SECONDS) continue;
      // Longer programs first (less likely by chance), then the closest pair, then the earliest.
      const rank: [number, number, number] = [-sorted[i].lines.length, gap, sorted[i].at];
      if (telepathyRank && !lexLess(rank, telepathyRank)) continue;
      telepathyRank = rank;
      telepathy = {
        problemId: k.split("|")[0],
        a: sorted[i - 1].studentId,
        b: sorted[i].studentId,
        at: new Date(sorted[i].at).toISOString(),
        gapSeconds: Math.round(gap),
        others: sorted.length - 2,
        silhouette: silhouette(sorted[i].lines),
        lineCount: sorted[i].lines.length,
      };
    }
  }

  // --- awards (one per student, always positive)
  const awards = computeAwards({ input, problems, byStudent, tracks, hintsOn, end, start });

  // --- per-student stats (for the titles)
  const stats: StudentStats[] = participants.map(({ id }) => {
    const own = byStudent.get(id) ?? [];
    const attempted = new Set(own.map((e) => e.problemId));
    let solved = 0;
    let clean = 0;
    let explainSolved = 0;
    let hints = 0;
    const topicCount = new Map<TopicId, number>();
    for (const problemId of attempted) {
      const problem = problems.get(problemId)!;
      hints += hintsOn(id, problemId);
      topicCount.set(problem.topicId, (topicCount.get(problem.topicId) ?? 0) + 1);
      if (!solvedOn(id, problemId)) continue;
      solved++;
      if (problem.type === "explain") explainSolved++;
      const track = tracks.get(key(id, problemId));
      if (track && !track.evals.some(isNotYet)) clean++;
    }
    const studentBlocks = new Set(own.flatMap((e) => e.lines.map((l) => l.blockId))).size;
    const mainTopic = [...topicCount.entries()].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? topics[0];
    return {
      studentId: id,
      attempted: attempted.size,
      solved,
      cleanSolves: clean,
      checks: own.length,
      blocks: studentBlocks,
      hints,
      explainSolved,
      minutesActive: own.length > 1 ? Math.round((time(own[own.length - 1].createdAt) - time(own[0].createdAt)) / 60_000) : 0,
      mainTopic,
    };
  });

  // --- superpower: the topic the class gets most right (latest answers)
  const latest = new Map<string, WrappedEvaluation>();
  for (const e of evaluations) latest.set(key(e.studentId, e.problemId), e);
  const accuracy = new Map<TopicId, { right: number; total: number }>();
  for (const e of latest.values()) {
    const topicId = problems.get(e.problemId)!.topicId;
    const acc = accuracy.get(topicId) ?? { right: 0, total: 0 };
    if (e.blockStatuses) {
      acc.right += e.blockStatuses.filter((s) => s === "ok").length;
      acc.total += e.blockStatuses.length;
    } else if (e.ratings) {
      acc.right += e.ratings.filter((r) => r === "correct").length;
      acc.total += e.ratings.length;
    }
    accuracy.set(topicId, acc);
  }
  const bestTopic = [...accuracy.entries()]
    .filter(([, a]) => a.total >= SUPERPOWER_MIN_LINES)
    .toSorted(([ta, a], [tb, b]) => b.right / b.total - a.right / a.total || ta.localeCompare(tb))[0];
  let superpower: WrappedFacts["superpower"] = null;
  if (bestTopic) {
    const [topicId, acc] = bestTopic;
    const perProblem = input.problems
      .filter((p) => p.topicId === topicId)
      .map((p) => {
        const attemptedBy = participants.filter((s) => tracks.has(key(s.id, p.id)));
        return { problemId: p.id, attempted: attemptedBy.length, solved: attemptedBy.filter((s) => solvedOn(s.id, p.id)).length };
      })
      .filter((p) => p.attempted >= 2 && p.solved > 0)
      .toSorted((a, b) => b.solved / b.attempted - a.solved / a.attempted || b.attempted - a.attempted);
    superpower = {
      topicId,
      accuracyPct: Math.round((acc.right / acc.total) * 100),
      linesChecked: acc.total,
      bestProblem: perProblem[0] ?? null,
    };
  }

  return { participants, simulated, topics, numbers, kryptonite, bloopers, telepathy, awards, stats, superpower };
}

function lexLess(a: readonly number[], b: readonly number[]): boolean {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

// ------------------------------------------------------------------ awards

type AwardContext = {
  input: WrappedInput;
  problems: Map<string, WrappedProblem>;
  byStudent: Map<string, WrappedEvaluation[]>;
  tracks: Map<string, { evals: WrappedEvaluation[]; solvedAt: number | null }>;
  hintsOn: (studentId: string, problemId: string) => number;
  start: number;
  end: number;
};

type Candidate = { studentId: string; detail: string; rank: number[] };

/** Fixed order: the rarer awards pick first, so more students get one. */
const AWARD_ORDER: AwardKind[] = ["speedrunner", "last_second_hero", "never_gives_up", "comeback_kid", "lone_wolf"];

function computeAwards(ctx: AwardContext): AwardFact[] {
  const { problems, byStudent, tracks, hintsOn, start, end } = ctx;
  const candidates: Record<AwardKind, Candidate[]> = {
    speedrunner: [],
    last_second_hero: [],
    never_gives_up: [],
    comeback_kid: [],
    lone_wolf: [],
  };

  const totalHints = new Map<string, number>();
  const solvedCount = new Map<string, number>();
  const lastSolve = new Map<string, number>();

  for (const [k, track] of tracks) {
    const [studentId, problemId] = k.split("|");
    const problem = problems.get(problemId)!;
    const title = `“${problem.title}”`;
    const hints = hintsOn(studentId, problemId);
    totalHints.set(studentId, (totalHints.get(studentId) ?? 0) + hints);
    if (track.solvedAt === null) continue;
    solvedCount.set(studentId, (solvedCount.get(studentId) ?? 0) + 1);
    lastSolve.set(studentId, Math.max(lastSolve.get(studentId) ?? 0, track.solvedAt));

    // Speedrunner: from the moment they were free (their previous answer on
    // anything, or the session start) to solving it.
    const own = byStudent.get(studentId) ?? [];
    const firstHere = time(track.evals[0].createdAt);
    const before = own.filter((e) => time(e.createdAt) < firstHere && e.problemId !== problemId).at(-1);
    const from = before ? time(before.createdAt) : start;
    const took = Math.max(0, track.solvedAt - from);
    candidates.speedrunner.push({ studentId, detail: `Solved ${title} in ${formatDuration(took)}`, rank: [took, track.solvedAt] });

    // Last-Second Hero: solved in the final minutes of the session.
    const left = end - track.solvedAt;
    if (left <= LAST_SECOND_WINDOW_SECONDS * 1000) {
      candidates.last_second_hero.push({ studentId, detail: `Solved ${title} right before the bell`, rank: [left] });
    }

    // Never Gives Up: the most checks on a problem they still solved.
    const checks = track.evals.length;
    if (checks >= NEVER_GIVES_UP_MIN_CHECKS) {
      candidates.never_gives_up.push({ studentId, detail: `${checks} tries on ${title}, and solved it`, rank: [-checks, track.solvedAt] });
    }

    // Comeback Kid: a run of misses, then solved with no hints at all.
    let streak = 0;
    let longest = 0;
    for (const e of track.evals) {
      streak = isNotYet(e) ? streak + 1 : 0;
      longest = Math.max(longest, streak);
    }
    if (longest >= COMEBACK_MIN_STREAK && hints === 0) {
      candidates.comeback_kid.push({ studentId, detail: `${longest} misses in a row, then ${title} with no hints`, rank: [-longest, track.solvedAt] });
    }
  }

  // Lone Wolf: solved problems without a single hint in the whole session.
  for (const [studentId, solved] of solvedCount) {
    if ((totalHints.get(studentId) ?? 0) > 0) continue;
    const label = solved === 1 ? "1 problem" : `${solved} problems`;
    candidates.lone_wolf.push({ studentId, detail: `${label} solved, zero hints`, rank: [-solved, lastSolve.get(studentId) ?? 0] });
  }

  const awarded = new Set<string>();
  const awards: AwardFact[] = [];
  for (const kind of AWARD_ORDER) {
    const best = candidates[kind]
      .toSorted((a, b) => (lexLess(a.rank, b.rank) ? -1 : lexLess(b.rank, a.rank) ? 1 : a.studentId.localeCompare(b.studentId)))
      .find((c) => !awarded.has(c.studentId));
    if (!best) continue;
    awarded.add(best.studentId);
    awards.push({ kind, studentId: best.studentId, detail: best.detail });
  }
  return awards;
}
