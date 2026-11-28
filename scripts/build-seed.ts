/**
 * Builds supabase/seed.sql from the problem bank: `npm run seed:build`.
 *
 * - Upserts topics, the misconception catalog and the problems of
 *   supabase/bank/<topic>.json (validated with lib/bank/schema.ts).
 * - Recreates the demo class DEMO01 with 25 SIMULATED students
 *   (is_simulated = true): a closed Variables session two days ago (so there
 *   is memory between sessions) and an active Loops session with
 *   evaluations, heatmap rows, progress, hints, diagnoses and memory.
 *   Patterns: 12 students think range includes its end, 6 reset the
 *   accumulator inside the loop, 5 finish ahead (two after a few misses),
 *   2 are halfway through and 1 solves the sum as the session's last answer.
 *   The history (earlier attempts without heatmap rows) feeds the Wrapped:
 *   two anonymous bloopers, a Never Gives Up, a Comeback Kid and a
 *   Last-Second Hero; 11 students share the same wrong program (telepathy).
 * - Creates SMOKE1, an empty class with an active Loops session for the
 *   automated smoke test (test students never pollute DEMO01).
 * - Creates TEAMUP, an empty class WITHOUT a session for live playtests with
 *   real people: the teacher opens the session from the dashboard (the AI
 *   picks the problems) while the students wait on the join screen.
 *
 * Output is deterministic (fixed ids, no randomness), so re-running the
 * script only changes seed.sql when the bank or this file changes. The SQL
 * is re-runnable: it deletes the DEMO01 class (everything hangs from it
 * with ON DELETE CASCADE) and upserts the catalog.
 *
 * Evaluation results follow BlocksEvaluation (lib/ai/evaluate-blocks.ts).
 * Explain results use a provisional shape ({ lines: [{ index, rating }] })
 * until the explanations endpoint defines its own.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { BankFile, TOPIC_IDS, type Problem } from "../lib/bank/schema";

const ROOT = process.cwd();
const BANK_DIR = path.join(ROOT, "supabase", "bank");
const OUT = path.join(ROOT, "supabase", "seed.sql");

// ---------------------------------------------------------------- helpers

/** Deterministic UUID (v5-like layout) from a name. */
function uid(name: string): string {
  const h = createHash("sha1").update(`codey-seed:${name}`).digest("hex");
  const variant = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const qj = (v: unknown) => `${q(JSON.stringify(v))}::jsonb`;
const qa = (arr: readonly string[]) => (arr.length ? `array[${arr.map(q).join(", ")}]::text[]` : `'{}'::text[]`);
/** Timestamp relative to the moment the seed runs. */
const ago = (minutes: number) => `now() - interval '${Math.round(minutes)} minutes'`;

function values(rows: string[][]): string {
  return rows.map((r) => `  (${r.join(", ")})`).join(",\n");
}

// ---------------------------------------------------------------- bank

const TOPIC_NAMES: Record<string, string> = {
  variables: "Variables",
  conditionals: "Conditionals",
  loops: "Loops",
};

const banks = TOPIC_IDS.map((topic) => {
  const raw = JSON.parse(fs.readFileSync(path.join(BANK_DIR, `${topic}.json`), "utf8"));
  return BankFile.parse(raw);
});

const problemById = new Map<string, Problem & { topic: string }>();
for (const bank of banks) for (const p of bank.problems) problemById.set(p.id, { ...p, topic: bank.topic });

function blocksSolution(id: string): string[] {
  const p = problemById.get(id);
  if (!p || p.type !== "blocks") throw new Error(`${id} is not a blocks problem in the bank`);
  return p.solutionLines;
}
function explainCode(id: string): string[] {
  const p = problemById.get(id);
  if (!p || p.type !== "explain") throw new Error(`${id} is not an explain problem in the bank`);
  return p.codeLines;
}

// ---------------------------------------------------------------- people

/** Full names, Notion-template style: a mixed class, first name and surname. */
const NAMES = [
  "Sofia Martínez", "Leo Park", "Laia Puig", "Marc Vidal", "Emma Chen", "Arnau Soler", "Aisha Rahman", "Lucas Moreau",
  "Nerea Costa", "Oriol Ferrer", "Carla Romero", "Hugo Navarro", "Mia Johnson", "Jan Novak", "Lucía Herrera", "Àlex Roca",
  "Sara Lindqvist", "Pau Serra", "Noa Ben-David", "Eric Wagner", "Clara Font", "Adrià Mas", "Paula Silva", "Nil Bosch", "Yuki Tanaka",
] as const;

type Profile = "range" | "accumulator" | "both" | "perfect" | "progress";

// 11 range + 1 both = 12 range_end_inclusive; 5 accumulator + 1 both = 6.
const PROFILE: Profile[] = [
  ...Array<Profile>(11).fill("range"),
  "both",
  ...Array<Profile>(5).fill("accumulator"),
  ...Array<Profile>(5).fill("perfect"),
  ...Array<Profile>(3).fill("progress"),
];
/** Range students still stuck on the first problem (streak 3, hints shown). */
const STUCK = new Set([8, 9, 10]);

const CLASS_ID = uid("class:DEMO01");
const studentId = (i: number) => uid(`student:${i}`);
const SESSION_VARS = uid("session:variables");
const SESSION_LOOPS = uid("session:loops");

// ---------------------------------------------------------------- loops answers

type BlockStatus = "ok" | "incorrect" | "unnecessary";
type LineStatus = "correct" | "wrong" | "missing";

type BlocksAttempt = {
  problem: string;
  lines: string[];
  solution: LineStatus[];
  student: BlockStatus[];
  misconception: { code: string; confidence: number } | null;
  reasoning: string;
};

const SUM = blocksSolution("loops-sum-to-n");
const TABLE = blocksSolution("loops-multiplication-table");
const FACT = blocksSolution("loops-factorial");

const SUM_RANGE = [SUM[0], SUM[1], "for i in range(1, n):", SUM[3], SUM[4]];
const SUM_ACC = [SUM[0], "for i in range(1, n + 1):", "    total = 0", SUM[3], SUM[4]];
const SUM_BOTH = [SUM[0], "for i in range(1, n):", "    total = 0", SUM[3], SUM[4]];
const TABLE_RANGE = [TABLE[0], "for i in range(1, 10):", TABLE[2]];

const R_RANGE =
  "Uses range(1, n): the loop stops at n - 1, so 5 is never added. The student believes range includes its end value.";
const R_ACC =
  "total = 0 is inside the loop, so the total restarts on every iteration and only the last value is kept.";
const R_BOTH =
  "Two separate errors: range(1, n) skips n, and total = 0 inside the loop restarts the sum on every iteration.";
const R_TABLE = "range(1, 10) stops at 9, so the last row (n × 10) is missing. Same range-end belief as before.";

function sumAttempt(profile: Profile): BlocksAttempt {
  switch (profile) {
    case "range":
      return { problem: "loops-sum-to-n", lines: SUM_RANGE, solution: ["correct", "correct", "wrong", "correct", "correct"], student: ["ok", "ok", "incorrect", "ok", "ok"], misconception: { code: "range_end_inclusive", confidence: 0.92 }, reasoning: R_RANGE };
    case "accumulator":
      return { problem: "loops-sum-to-n", lines: SUM_ACC, solution: ["correct", "wrong", "correct", "correct", "correct"], student: ["ok", "ok", "incorrect", "ok", "ok"], misconception: { code: "accumulator_reset_in_loop", confidence: 0.9 }, reasoning: R_ACC };
    case "both":
      return { problem: "loops-sum-to-n", lines: SUM_BOTH, solution: ["correct", "wrong", "wrong", "correct", "correct"], student: ["ok", "incorrect", "incorrect", "ok", "ok"], misconception: { code: "range_end_inclusive", confidence: 0.81 }, reasoning: R_BOTH };
    case "progress":
      return { problem: "loops-sum-to-n", lines: SUM.slice(0, 3), solution: ["correct", "correct", "correct", "missing", "missing"], student: ["ok", "ok", "ok"], misconception: null, reasoning: "Correct so far; the loop body and the print are still missing." };
    case "perfect":
      return { problem: "loops-sum-to-n", lines: SUM, solution: SUM.map(() => "correct" as const), student: SUM.map(() => "ok" as const), misconception: null, reasoning: "" };
  }
}

// ---------------------------------------------------------------- builders

const sql: string[] = [];
const push = (s: string) => sql.push(s);

push(`-- Codey · seed (GENERATED by scripts/build-seed.ts, do not edit by hand)
-- Run after supabase/migrations/0001_init.sql. Re-runnable.
-- Demo data is SYNTHETIC: every DEMO01 student has is_simulated = true.
begin;
`);

// Catalog
push(`-- Topics\ninsert into public.topics (id, name, position) values\n${values(
  TOPIC_IDS.map((t, i) => [q(t), q(TOPIC_NAMES[t]), String(i + 1)]),
)}\non conflict (id) do update set name = excluded.name, position = excluded.position;\n`);

const misconceptionRows = banks.flatMap((b) =>
  b.misconceptions.map((m) => [q(m.code), q(b.topic), q(m.concept), q(m.description)]),
);
push(`-- Misconception catalog\ninsert into public.misconceptions (code, topic_id, concept, description) values\n${values(misconceptionRows)}\non conflict (code) do update set topic_id = excluded.topic_id, concept = excluded.concept, description = excluded.description;\n`);

const problemRows = banks.flatMap((b) =>
  b.problems.map((p, i) => [
    q(p.id), q(b.topic), q(p.type), q(p.title), q(p.statement), String(p.difficulty),
    qa(p.targetMisconceptions), String(i + 1),
    p.type === "blocks" ? qj(p.solutionLines) : "null",
    p.type === "explain" ? qj(p.codeLines) : "null",
    p.type === "explain" ? qj(p.referenceExplanations) : "null",
  ]),
);
push(`-- Problem bank\ninsert into public.problems (id, topic_id, type, title, statement, difficulty, target_misconceptions, position, solution_lines, code_lines, reference_explanations) values\n${values(problemRows)}\non conflict (id) do update set topic_id = excluded.topic_id, type = excluded.type, title = excluded.title, statement = excluded.statement, difficulty = excluded.difficulty, target_misconceptions = excluded.target_misconceptions, position = excluded.position, solution_lines = excluded.solution_lines, code_lines = excluded.code_lines, reference_explanations = excluded.reference_explanations;\n`);

// Cached AI verdicts belong to the previous version of the bank.
push(`-- Evaluation cache is tied to the bank version: clear it on every seed\ndelete from public.evaluation_cache;\n`);

// Demo class
push(`-- Demo class (cascade deletes its sessions, students and all their data)
delete from public.classes where join_code = 'DEMO01';
insert into public.classes (id, name, join_code, created_at) values
  (${q(CLASS_ID)}, 'Demo class · 1st Bachillerato', 'DEMO01', ${ago(60 * 24 * 7)});
`);

push(`insert into public.students (id, class_id, name, is_simulated, created_at) values\n${values(
  NAMES.map((name, i) => [q(studentId(i)), q(CLASS_ID), q(name), "true", ago(60 * 24 * 7 - i)]),
)};\n`);

// ---- Session 1: Variables, closed two days ago (memory between sessions)
const VARS_START = 60 * 48;
push(`-- Session 1 · Variables (closed, two days ago)
insert into public.sessions (id, class_id, topic_id, status, created_at) values
  (${q(SESSION_VARS)}, ${q(CLASS_ID)}, 'variables', 'closed', ${ago(VARS_START)});
insert into public.session_problems (session_id, problem_id, position, reason) values
  (${q(SESSION_VARS)}, 'variables-sum-two', 1, 'Warm-up: assignment and printing a computed value.'),
  (${q(SESSION_VARS)}, 'variables-swap', 2, 'Swapping two values exposes whether students read = as copying or as linking.'),
  (${q(SESSION_VARS)}, 'variables-explain-copy', 3, 'Explaining y = x then x = 10 checks if they think variables stay linked.');
`);

const varsSwap = blocksSolution("variables-swap");
// Students 0..6 swapped without a temporary variable; later fixed it.
const SWAP_WRONG = new Set([0, 1, 2, 3, 12, 13, 22]);
const varsLineRows: string[][] = [];
const varsEvalRows: string[][] = [];
const varsDiagRows: string[][] = [];
NAMES.forEach((_, i) => {
  const wrong = SWAP_WRONG.has(i);
  const statuses: LineStatus[] = varsSwap.map((_, k) => (wrong && (k === 2 || k === 3) ? "wrong" : "correct"));
  statuses.forEach((st, k) =>
    varsLineRows.push([q(SESSION_VARS), q("variables-swap"), q(studentId(i)), String(k), q(st), ago(VARS_START - 30)]),
  );
  if (wrong) {
    const evalId = uid(`eval:vars:${i}`);
    const lines = [varsSwap[0], varsSwap[1], "a = b", "b = a", varsSwap[5]];
    varsEvalRows.push([
      q(evalId), q(SESSION_VARS), q(studentId(i)), q("variables-swap"),
      qj({ code: lines.join("\n"), lines: lines.map((t, k) => ({ text: t, blockId: `b${i}-${k}` })) }),
      qj({ solutionLines: ["correct", "correct", "wrong", "wrong", "correct", "correct"], studentLines: ["ok", "ok", "incorrect", "incorrect", "ok"], solved: false, misconception: { code: "swap_without_temp", confidence: 0.88 }, reasoning: "Writes a = b and then b = a without a temporary variable, so both end up with the same value.", source: "ai" }),
      "false", q("ai"), ago(VARS_START - 25),
    ]);
    varsDiagRows.push([q(uid(`diag:vars:${i}`)), q(evalId), q(studentId(i)), q("swap_without_temp"), "0.88", q("Writes a = b and then b = a without a temporary variable, so both end up with the same value."), ago(VARS_START - 25)]);
  }
});
push(`insert into public.line_results (session_id, problem_id, student_id, line_index, status, updated_at) values\n${values(varsLineRows)};\n`);
push(`insert into public.evaluations (id, session_id, student_id, problem_id, answer, result, solved, source, created_at) values\n${values(varsEvalRows)};\n`);
push(`insert into public.diagnoses (id, evaluation_id, student_id, misconception_code, confidence, reasoning, created_at) values\n${values(varsDiagRows)};\n`);

// ---- Session 2: Loops, active (started 25 minutes ago)
const LOOPS_START = 25;
push(`-- Session 2 · Loops (active, started ${LOOPS_START} minutes ago)
insert into public.sessions (id, class_id, topic_id, status, created_at) values
  (${q(SESSION_LOOPS)}, ${q(CLASS_ID)}, 'loops', 'active', ${ago(LOOPS_START)});
insert into public.session_problems (session_id, problem_id, position, reason) values
  (${q(SESSION_LOOPS)}, 'loops-sum-to-n', 1, 'Covers the two most common loop errors at once: where range stops and where the accumulator starts.'),
  (${q(SESSION_LOOPS)}, 'loops-multiplication-table', 2, 'Short follow-up on range end values with a visible result per line.'),
  (${q(SESSION_LOOPS)}, 'loops-factorial', 3, 'Same loop shape with a product, for students who finish early.'),
  (${q(SESSION_LOOPS)}, 'loops-explain-accumulator', 4, 'Reading range(n) line by line checks that range starts at 0 and stops before n.');
`);

const loopEvalRows: string[][] = [];
const loopLineRows: string[][] = [];
const loopDiagRows: string[][] = [];
const progressRows: string[][] = [];
const hintRows: string[][] = [];

function addBlocksAttempt(i: number, a: BlocksAttempt, minutesAgo: number, key: string) {
  const evalId = uid(`eval:loops:${key}:${i}`);
  const solved = a.solution.every((s) => s === "correct") && !a.student.includes("incorrect");
  const result = {
    solutionLines: a.solution,
    studentLines: a.student,
    solved,
    misconception: a.misconception,
    reasoning: a.reasoning,
    source: solved ? "exact" : "ai",
  };
  loopEvalRows.push([
    q(evalId), q(SESSION_LOOPS), q(studentId(i)), q(a.problem),
    qj({ code: a.lines.join("\n"), lines: a.lines.map((t, k) => ({ text: t, blockId: `b${i}-${key}-${k}` })) }),
    qj(result), String(solved), q(solved ? "exact" : "ai"), ago(minutesAgo),
  ]);
  a.solution.forEach((st, k) =>
    loopLineRows.push([q(SESSION_LOOPS), q(a.problem), q(studentId(i)), String(k), q(st), ago(minutesAgo)]),
  );
  if (a.misconception) {
    loopDiagRows.push([q(uid(`diag:loops:${key}:${i}`)), q(evalId), q(studentId(i)), q(a.misconception.code), String(a.misconception.confidence), q(a.reasoning), ago(minutesAgo)]);
  }
  return solved;
}

/**
 * An earlier attempt that is no longer the latest one: an evaluation (and its
 * diagnosis) without heatmap rows, which only keep each student's last state.
 * Gives the Wrapped its history (bloopers, comebacks, retries).
 */
function addHistoryAttempt(i: number, a: BlocksAttempt, minutesAgo: number, key: string) {
  const evalId = uid(`eval:loops:${key}:${i}`);
  loopEvalRows.push([
    q(evalId), q(SESSION_LOOPS), q(studentId(i)), q(a.problem),
    qj({ code: a.lines.join("\n"), lines: a.lines.map((t, k) => ({ text: t, blockId: `b${i}-${key}-${k}` })) }),
    qj({ solutionLines: a.solution, studentLines: a.student, solved: false, misconception: a.misconception, reasoning: a.reasoning, source: "ai" }),
    "false", q("ai"), ago(minutesAgo),
  ]);
  if (a.misconception) {
    loopDiagRows.push([q(uid(`diag:loops:${key}:${i}`)), q(evalId), q(studentId(i)), q(a.misconception.code), String(a.misconception.confidence), q(a.reasoning), ago(minutesAgo)]);
  }
}

// ---- Wrapped extras: history that makes the end-of-session Wrapped real
// (lib/wrapped/compute.ts). Bloopers: wrong programs with no line of the
// solution. Never Gives Up: 4 misses on the table, a hint, then solved.
// Comeback Kid: 2 misses on the factorial, then solved with no hints.
// Last-Second Hero: a halfway student solves the sum as the very last answer.
const BLOOPERS: Record<number, BlocksAttempt> = {
  13: { problem: "loops-sum-to-n", lines: ["n = 5", "for i in range(1, 1):", "    print(i)"], solution: ["correct", "missing", "wrong", "missing", "missing"], student: ["ok", "incorrect", "unnecessary"], misconception: null, reasoning: "range(1, 1) is empty: the loop body never runs, and it prints i instead of adding it up." },
  4: { problem: "loops-sum-to-n", lines: ["n = 5", "for i in range(5, 1):", "    total = i", "print(i)"], solution: ["correct", "missing", "wrong", "wrong", "wrong"], student: ["ok", "incorrect", "incorrect", "unnecessary"], misconception: null, reasoning: "range(5, 1) counts nothing (it would need a negative step), total is overwritten and i is printed." },
};
const NEVER_GIVES_UP = 19;
const COMEBACK = 18;
const LAST_SECOND = 23;
/** The last answer of the session, a few minutes after the seed runs. */
const LAST_SECOND_AT = -6;
const TABLE_MISS: BlocksAttempt = { problem: "loops-multiplication-table", lines: TABLE_RANGE, solution: ["correct", "wrong", "correct"], student: ["ok", "incorrect", "ok"], misconception: { code: "range_end_inclusive", confidence: 0.86 }, reasoning: R_TABLE };
const FACT_ZERO: BlocksAttempt = { problem: "loops-factorial", lines: [FACT[0], "factorial = 0", FACT[2], FACT[3], FACT[4]], solution: ["correct", "wrong", "correct", "correct", "correct"], student: ["ok", "incorrect", "ok", "ok", "ok"], misconception: { code: "product_init_zero", confidence: 0.88 }, reasoning: "factorial = 0 makes every product 0: an accumulated product starts at 1." };

PROFILE.forEach((profile, i) => {
  const t0 = LOOPS_START - 4 - (i % 7); // first answers 4–10 minutes after start
  const sum = sumAttempt(profile);
  if (BLOOPERS[i]) addHistoryAttempt(i, BLOOPERS[i], t0 - 3, "blooper");
  const lastSecond = i === LAST_SECOND;
  if (lastSecond) addHistoryAttempt(i, sum, t0 - 6, "sum-early");
  const sumAt = lastSecond ? LAST_SECOND_AT : t0 - 6;
  const sumSolved = addBlocksAttempt(i, lastSecond ? sumAttempt("perfect") : sum, sumAt, "sum");
  const stuck = STUCK.has(i);
  progressRows.push([
    q(SESSION_LOOPS), q(studentId(i)), q("loops-sum-to-n"),
    String(stuck ? 3 : profile === "progress" || profile === "perfect" ? 0 : 1),
    String(stuck ? 2 : 0), String(sumSolved), ago(sumAt),
  ]);
  if (stuck) {
    hintRows.push([q(uid(`hint:${i}:1`)), q(SESSION_LOOPS), q(studentId(i)), q("loops-sum-to-n"), q("Count which numbers the loop visits when n = 5. Does it ever reach 5?"), ago(t0 - 8)]);
    hintRows.push([q(uid(`hint:${i}:2`)), q(SESSION_LOOPS), q(studentId(i)), q("loops-sum-to-n"), q("range(a, b) starts at a and stops just before b. Which value of b makes the loop include n?"), ago(t0 - 12)]);
  }

  // Second problem: range students who moved on repeat the range error.
  if ((profile === "range" && !stuck) || profile === "perfect") {
    const table: BlocksAttempt =
      profile === "range"
        ? { problem: "loops-multiplication-table", lines: TABLE_RANGE, solution: ["correct", "wrong", "correct"], student: ["ok", "incorrect", "ok"], misconception: { code: "range_end_inclusive", confidence: 0.94 }, reasoning: R_TABLE }
        : { problem: "loops-multiplication-table", lines: TABLE, solution: ["correct", "correct", "correct"], student: ["ok", "ok", "ok"], misconception: null, reasoning: "" };
    if (i === NEVER_GIVES_UP) {
      for (let k = 4; k >= 1; k--) addHistoryAttempt(i, TABLE_MISS, t0 - 12 + k, `table-miss-${k}`);
      hintRows.push([q(uid(`hint:${i}:table`)), q(SESSION_LOOPS), q(studentId(i)), q("loops-multiplication-table"), q("Write down every value i takes. Does the table ever reach n × 10?"), ago(t0 - 12 + 1)]);
    }
    const solved = addBlocksAttempt(i, table, t0 - 12, "table");
    progressRows.push([q(SESSION_LOOPS), q(studentId(i)), q("loops-multiplication-table"), String(solved ? 0 : 1), i === NEVER_GIVES_UP ? "1" : "0", String(solved), ago(t0 - 12)]);
  }

  // Students with no errors are already on the factorial and the explanation.
  if (profile === "perfect") {
    const fact: BlocksAttempt = { problem: "loops-factorial", lines: FACT, solution: FACT.map(() => "correct" as const), student: FACT.map(() => "ok" as const), misconception: null, reasoning: "" };
    if (i === COMEBACK) {
      addHistoryAttempt(i, FACT_ZERO, t0 - 16 + 2, "fact-miss-1");
      addHistoryAttempt(i, FACT_ZERO, t0 - 16 + 1, "fact-miss-2");
    }
    addBlocksAttempt(i, fact, t0 - 16, "fact");
    progressRows.push([q(SESSION_LOOPS), q(studentId(i)), q("loops-factorial"), "0", "0", "true", ago(t0 - 16)]);

    const code = explainCode("loops-explain-accumulator");
    const ratings = code.map((_, k) => (i === 20 && k === 2 ? "partial" : "correct"));
    const explanations = [
      "Sets n to 4.",
      "Starts the total at zero before the loop.",
      i === 20 ? "Repeats the loop 4 times, from 1 to 4." : "Repeats the indented line with i = 0, 1, 2 and 3.",
      "Adds the current i to the running total.",
      "Prints the final total, 6.",
    ];
    const evalId = uid(`eval:loops:explain:${i}`);
    loopEvalRows.push([
      q(evalId), q(SESSION_LOOPS), q(studentId(i)), q("loops-explain-accumulator"),
      qj({ explanations }),
      qj({ lines: ratings.map((rating, index) => ({ index, rating })), solved: !ratings.includes("partial") }),
      String(!ratings.includes("partial")), q("ai"), ago(t0 - 19),
    ]);
    ratings.forEach((rating, k) =>
      loopLineRows.push([q(SESSION_LOOPS), q("loops-explain-accumulator"), q(studentId(i)), String(k), q(rating === "partial" ? "partial" : "correct"), ago(t0 - 19)]),
    );
    if (i === 20) {
      loopDiagRows.push([q(uid(`diag:loops:explain:${i}`)), q(evalId), q(studentId(i)), q("range_starts_at_one"), "0.74", q("Says the loop goes from 1 to 4: range(n) actually starts at 0."), ago(t0 - 19)]);
    }
    progressRows.push([q(SESSION_LOOPS), q(studentId(i)), q("loops-explain-accumulator"), "0", "0", String(!ratings.includes("partial")), ago(t0 - 19)]);
  }
});

push(`insert into public.evaluations (id, session_id, student_id, problem_id, answer, result, solved, source, created_at) values\n${values(loopEvalRows)};\n`);
push(`insert into public.line_results (session_id, problem_id, student_id, line_index, status, updated_at) values\n${values(loopLineRows)};\n`);
push(`insert into public.diagnoses (id, evaluation_id, student_id, misconception_code, confidence, reasoning, created_at) values\n${values(loopDiagRows)};\n`);
push(`insert into public.student_progress (session_id, student_id, problem_id, wrong_streak, hints_shown, solved, updated_at) values\n${values(progressRows)};\n`);
push(`insert into public.hints (id, session_id, student_id, problem_id, text, created_at) values\n${values(hintRows)};\n`);

// ---- Memory: student_misconceptions (aggregated from both sessions)
type Memory = { confidence: number; evidence: number; resolved: boolean; minutesAgo: number };
const memory = new Map<string, Memory>();
const remember = (i: number, code: string, m: Memory) => memory.set(`${i}|${code}`, m);

SWAP_WRONG.forEach((i) => remember(i, "swap_without_temp", { confidence: 0.35, evidence: 1, resolved: true, minutesAgo: VARS_START - 40 }));
PROFILE.forEach((profile, i) => {
  if (profile === "range" || profile === "both") {
    const evidence = STUCK.has(i) ? 3 : profile === "range" ? 2 : 1;
    remember(i, "range_end_inclusive", { confidence: Math.min(0.95, 0.6 + 0.12 * evidence), evidence, resolved: false, minutesAgo: 10 });
  }
  if (profile === "accumulator" || profile === "both") {
    remember(i, "accumulator_reset_in_loop", { confidence: 0.82, evidence: 1, resolved: false, minutesAgo: 12 });
  }
});
remember(20, "range_starts_at_one", { confidence: 0.6, evidence: 1, resolved: false, minutesAgo: 6 });
remember(COMEBACK, "product_init_zero", { confidence: 0.4, evidence: 2, resolved: true, minutesAgo: 2 });

const memoryRows = [...memory.entries()].map(([key, m]) => {
  const [i, code] = key.split("|");
  return [q(studentId(Number(i))), q(code), m.confidence.toFixed(2), String(m.evidence), String(m.resolved), ago(m.minutesAgo)];
});
push(`-- Memory between sessions\ninsert into public.student_misconceptions (student_id, misconception_code, confidence, evidence_count, resolved, updated_at) values\n${values(memoryRows)};\n`);

// ---- SMOKE1: empty class for automated tests (npm run smoke), so test
// students never show up in the DEMO01 dashboard during a demo.
const SMOKE_CLASS = uid("class:SMOKE1");
const SMOKE_SESSION = uid("session:smoke-loops");
push(`-- SMOKE1 · class for automated tests (keeps test students out of DEMO01)
delete from public.classes where join_code = 'SMOKE1';
insert into public.classes (id, name, join_code, created_at) values
  (${q(SMOKE_CLASS)}, 'Automated tests (do not use in class)', 'SMOKE1', ${ago(60)});
insert into public.sessions (id, class_id, topic_id, status, created_at) values
  (${q(SMOKE_SESSION)}, ${q(SMOKE_CLASS)}, 'loops', 'active', ${ago(60)});
insert into public.session_problems (session_id, problem_id, position, reason) values
  (${q(SMOKE_SESSION)}, 'loops-sum-to-n', 1, 'Smoke test problem (blocks).'),
  (${q(SMOKE_SESSION)}, 'loops-factorial', 2, 'Smoke test problem (blocks, exact match).'),
  (${q(SMOKE_SESSION)}, 'loops-explain-accumulator', 3, 'Smoke test problem (explain).');
`);

// ---- TEAMUP: empty class, no session, for live playtests with real people
// (one teacher, the rest students). The teacher starts the session.
const TEAM_CLASS = uid("class:TEAMUP");
push(`-- TEAMUP · class for live playtests (no students, no session)
delete from public.classes where join_code = 'TEAMUP';
insert into public.classes (id, name, join_code, created_at) values
  (${q(TEAM_CLASS)}, 'Team playtest', 'TEAMUP', ${ago(30)});
`);

push(`commit;\n`);

fs.writeFileSync(OUT, sql.join("\n"));
console.log(
  `✓ supabase/seed.sql · ${problemById.size} problems, ${NAMES.length} simulated students, ` +
    `${varsEvalRows.length + loopEvalRows.length} evaluations, ${varsLineRows.length + loopLineRows.length} heatmap rows, ` +
    `${memoryRows.length} memory rows`,
);
