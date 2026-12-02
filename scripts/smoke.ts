/**
 * Smoke test of the API: `npm run smoke`.
 *
 *   SMOKE_BASE_URL=https://codey-alpha.vercel.app npm run smoke
 *   SMOKE_TEACHER_PIN=… npm run smoke     # also the teacher side
 *
 * Talks ONLY to the public HTTP API (fetch + a tiny cookie jar): never to
 * Supabase, never reads .env.local. Always joins the test class SMOKE1 (seeded
 * with an active Loops session: loops-sum-to-n, loops-factorial,
 * loops-explain-accumulator), never DEMO01, with a unique name per run.
 *
 * Blocks programs are built as real Codey blocks in a headless Blockly
 * workspace and turned into `lines` with generateProgram(), so the test also
 * exercises the real generator. Two AI calls per run: one blocks evaluation
 * (made unique per run so it never comes from the cache) and one set of
 * explanations.
 *
 * Teacher side (only with SMOKE_TEACHER_PIN): login, topics, classes, SMOKE1's
 * teacher key (opens SMOKE1 and no other class), the SMOKE1 heatmap, a class hint (rejected if it leaks a solution line, an AI
 * draft, then sent and seen by the student) and the topic switch there and
 * back (AI only the first time SMOKE1 visits Conditionals). Exit code 1 if
 * any check fails.
 */
import fs from "node:fs";
import path from "node:path";

import * as Blockly from "blockly/core";

import { BankFile } from "../lib/bank/schema";
import { BLOCK_TYPES, generateProgram, registerCodeyBlocks, setProblemVariables } from "../lib/blockly";
import {
  API,
  deriveVariables,
  type EvaluationData,
  type ChangeTopicData,
  type ClassesData,
  type ClassHintDraftData,
  type ExplanationData,
  type HeatmapData,
  type JoinData,
  type SendAnnouncementData,
  type SendClassHintData,
  type StudentSessionData,
  type TopicsData,
} from "../lib/contracts";

const BASE_URL = (process.env.SMOKE_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const TEACHER_PIN = process.env.SMOKE_TEACHER_PIN ?? "";
const JOIN_CODE = "SMOKE1";
const UNKNOWN_CODE = "ZZ9QX0";
const TIMEOUT_MS = 70_000;
/** Above this, a cached (or exact, no AI) evaluation is not "fast". */
const FAST_MS = 2_500;
/** Fixed feedback for a blank line (lib/ai/explanation-evaluation.ts). */
const EMPTY_LINE_FEEDBACK = "Write what this line does in your own words.";

const SUM = "loops-sum-to-n";
const FACTORIAL = "loops-factorial";
const EXPLAIN = "loops-explain-accumulator";
const NOT_IN_SESSION = "loops-countdown-while";

const runStamp = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
const studentName = `Smoke ${runStamp}`;

// ------------------------------------------------------------------ bank

const bank = BankFile.parse(
  JSON.parse(fs.readFileSync(path.join(process.cwd(), "supabase", "bank", "loops.json"), "utf8")),
);
const bankProblem = (id: string) => {
  const problem = bank.problems.find((p) => p.id === id);
  if (!problem) throw new Error(`${id} is not in supabase/bank/loops.json`);
  return problem;
};
type BankProblem = ReturnType<typeof bankProblem>;
function bankOf<K extends BankProblem["type"]>(id: string, type: K): Extract<BankProblem, { type: K }> {
  const problem = bankProblem(id);
  if (problem.type !== type) throw new Error(`${id} should be a ${type} problem in the bank`);
  return problem as Extract<BankProblem, { type: K }>;
}
const sumProblem = bankOf(SUM, "blocks");
const factorialProblem = bankOf(FACTORIAL, "blocks");
const explainProblem = bankOf(EXPLAIN, "explain");

/**
 * Solution lines that must never reach a student. Lines that are also code of
 * the explain problem (shown on purpose) or that appear in a statement
 * ("Given n = 5") are not secrets, so they are left out.
 */
const publicText = [
  ...explainProblem.codeLines.map((l) => l.trim()),
  ...bank.problems.map((p) => p.statement),
];
const secretLines = [...new Set([...sumProblem.solutionLines, ...factorialProblem.solutionLines].map((l) => l.trim()))]
  .filter((line) => !publicText.some((text) => text.includes(line)));
const referenceExplanations = explainProblem.referenceExplanations;

/** JSON-escaped form, to search inside a raw response body. */
const inJson = (text: string) => JSON.stringify(text).slice(1, -1);

function leaksIn(raw: string, forbiddenWords: readonly RegExp[]): string[] {
  const found = secretLines.filter((line) => raw.includes(inJson(line))).map((l) => `solution line ${JSON.stringify(l)}`);
  found.push(...referenceExplanations.filter((r) => raw.includes(inJson(r))).map(() => "a reference explanation"));
  for (const word of forbiddenWords) if (word.test(raw)) found.push(`${word}`);
  return found;
}
const SESSION_WORDS = [/solution/i, /reference/i, /reasoning/i, /misconception/i];
const RESPONSE_KEYS = [/"reasoning"\s*:/, /"misconception\w*"\s*:/, /"solution\w*"\s*:/, /"reference\w*"\s*:/];

// ------------------------------------------------------------------ blocks

type BlockJson = Record<string, unknown>;
const v = (name: string): BlockJson => ({ type: BLOCK_TYPES.variable, fields: { VAR: name } });
const num = (n: number): BlockJson => ({ type: BLOCK_TYPES.number, fields: { NUM: n } });
const text = (t: string): BlockJson => ({ type: BLOCK_TYPES.text, fields: { TEXT: t } });
const op = (o: string, a: BlockJson, b: BlockJson): BlockJson => ({
  type: BLOCK_TYPES.arithmetic,
  fields: { OP: o },
  inputs: { A: { block: a }, B: { block: b } },
});
const assign = (id: string, name: string, value: BlockJson): BlockJson => ({
  type: BLOCK_TYPES.assign,
  id,
  fields: { VAR: name },
  inputs: { VALUE: { block: value } },
});
const print = (id: string, value: BlockJson): BlockJson => ({ type: BLOCK_TYPES.print, id, inputs: { VALUE: { block: value } } });
const forRange = (id: string, name: string, from: BlockJson, to: BlockJson, body: BlockJson[]): BlockJson => ({
  type: BLOCK_TYPES.forRange,
  id,
  fields: { VAR: name },
  inputs: { FROM: { block: from }, TO: { block: to }, ...(body.length ? { DO: chain(body) } : {}) },
});
function chain(stmts: BlockJson[]): { block: BlockJson } {
  for (let k = 0; k < stmts.length - 1; k++) stmts[k].next = { block: stmts[k + 1] };
  return { block: stmts[0] };
}

/** Loads a stack of statements into a headless workspace and generates the program. */
function program(variables: string[], stmts: BlockJson[]) {
  const ws = new Blockly.Workspace();
  setProblemVariables(variables, ws);
  Blockly.serialization.workspaces.load(
    { blocks: { languageVersion: 0, blocks: [{ ...chain(stmts).block, x: 0, y: 0 }] } },
    ws,
  );
  const generated = generateProgram(ws);
  ws.dispose();
  return generated;
}

registerCodeyBlocks();

// for i in range(1, n + 1): factorial = factorial * i — exactly the bank solution.
const factorialProgram = program(deriveVariables(factorialProblem.solutionLines), [
  assign("f-n", "n", num(5)),
  assign("f-init", "factorial", num(1)),
  forRange("f-for", "i", num(1), op("+", v("n"), num(1)), [assign("f-acc", "factorial", op("*", v("factorial"), v("i")))]),
  print("f-print", v("factorial")),
]);

// Wrong sum: range(1, n) stops at n - 1. The extra print with the run stamp
// makes the program unique per run, so the first call really reaches the AI
// (the evaluation cache is shared by every student).
const WRONG_FOR = "s-for";
const wrongSumProgram = program(deriveVariables(sumProblem.solutionLines), [
  assign("s-n", "n", num(5)),
  assign("s-init", "total", num(0)),
  forRange(WRONG_FOR, "i", num(1), v("n"), [assign("s-acc", "total", op("+", v("total"), v("i")))]),
  print("s-print", v("total")),
  print("s-stamp", text(`smoke ${runStamp}`)),
]);

const goodExplanations = [
  "Stores the number 4 in the variable n.",
  "Sets total to 0 before the loop starts, so it can collect the sum.",
  "Loops 4 times with i going 0, 1, 2, 3, because range(n) starts at 0 and stops before n.",
  "Adds the current value of i to total on every pass, so total becomes 0, 1, 3 and then 6.",
  "After the loop finishes it prints total once, which is 6.",
];

// ------------------------------------------------------------------ http

const jar = new Map<string, string>();
let lastSetCookies: string[] = [];

type Reply<T> = { status: number; raw: string; body: { success: boolean; data: T | null; error: string | null } | null; ms: number };

async function call<T>(method: "GET" | "POST", route: string, payload?: unknown): Promise<Reply<T>> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (payload !== undefined) headers["content-type"] = "application/json";
  if (jar.size) headers.cookie = [...jar].map(([k, val]) => `${k}=${val}`).join("; ");
  const started = performance.now();
  const res = await fetch(BASE_URL + route, {
    method,
    headers,
    body: payload === undefined ? undefined : JSON.stringify(payload),
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const raw = await res.text();
  const ms = Math.round(performance.now() - started);
  lastSetCookies = res.headers.getSetCookie();
  for (const cookie of lastSetCookies) {
    const [pair, ...attrs] = cookie.split(";");
    const eq = pair.indexOf("=");
    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1).trim();
    const expired = attrs.some((a) => /^\s*max-age=0\s*$/i.test(a)) || value === "";
    if (expired) jar.delete(name);
    else jar.set(name, value);
  }
  let body: Reply<T>["body"] = null;
  try {
    body = JSON.parse(raw);
  } catch {
    // Not JSON (e.g. a platform error page): checks below report it.
  }
  return { status: res.status, raw, body, ms };
}

// ------------------------------------------------------------------ runner

class CheckError extends Error {}
function expect(cond: unknown, message: string): asserts cond {
  if (!cond) throw new CheckError(message);
}
const short = (r: Reply<unknown>) => `HTTP ${r.status} ${r.raw.slice(0, 300)}`;
function expectOk<T>(r: Reply<T>): T {
  expect(r.status === 200 && r.body?.success === true && r.body.data != null, `expected 200 success, got ${short(r)}`);
  return r.body.data as T;
}
function expectFail(r: Reply<unknown>, status: number) {
  expect(
    r.status === status && r.body?.success === false && typeof r.body.error === "string" && r.body.error.length > 0,
    `expected ${status} with an error message, got ${short(r)}`,
  );
  return r.body.error as string;
}
function expectNoLeak(r: Reply<unknown>, words: readonly RegExp[]) {
  const leaks = leaksIn(r.raw, words);
  expect(leaks.length === 0, `response leaks: ${leaks.join(", ")}`);
}

let failures = 0;
let warnings = 0;
const notes: string[] = [];
const fmt = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms} ms`);

/** Runs one check; returns its value or undefined if it failed. */
async function check<T>(label: string, fn: () => Promise<T>): Promise<T | undefined> {
  const started = performance.now();
  try {
    const value = await fn();
    const detail = notes.splice(0).join("; ");
    console.log(`✓ ${label} (${fmt(Math.round(performance.now() - started))})${detail ? ` — ${detail}` : ""}`);
    return value;
  } catch (error) {
    failures++;
    notes.length = 0;
    const message = error instanceof CheckError ? error.message : String(error);
    console.log(`✗ ${label} (${fmt(Math.round(performance.now() - started))})\n    ${message}`);
    return undefined;
  }
}
const note = (s: string) => notes.push(s);
const warn = (s: string) => {
  warnings++;
  notes.push(`WARNING: ${s}`);
};

// ------------------------------------------------------------------ checks

async function main() {
  const started = performance.now();
  console.log(`Codey smoke test → ${BASE_URL}`);
  console.log(`Class ${JOIN_CODE}, student "${studentName}"\n`);

  // Local precondition: the real generator reproduces the bank solution.
  const generatorOk = await check("generator: factorial blocks produce the bank solution exactly", async () => {
    const texts = factorialProgram.lines.map((l) => l.text);
    expect(
      JSON.stringify(texts) === JSON.stringify(factorialProblem.solutionLines),
      `got ${JSON.stringify(texts)}, expected ${JSON.stringify(factorialProblem.solutionLines)}`,
    );
    expect(wrongSumProgram.lines[2]?.text === "for i in range(1, n):", `wrong sum line 3 is ${wrongSumProgram.lines[2]?.text}`);
    note(`${secretLines.length} secret solution lines watched`);
    return true;
  });

  // 1. Health
  await check("GET /api/health → db ok, schema ok", async () => {
    const data = expectOk<{ db: string; schema: string }>(await call("GET", "/api/health"));
    expect(data.db === "ok" && data.schema === "ok", `got ${JSON.stringify(data)}`);
  });

  // 2. No cookie
  await check("GET /api/student/session without cookie → 401", async () => {
    expectFail(await call("GET", API.studentSession), 401);
  });

  // 3. Join
  await check("POST /api/join bad code → 400 with message", async () => {
    const error = expectFail(await call("POST", API.join, { joinCode: "ab", name: studentName }), 400);
    note(`"${error}"`);
  });
  await check("POST /api/join unknown code → 404", async () => {
    expectFail(await call("POST", API.join, { joinCode: UNKNOWN_CODE, name: studentName }), 404);
    expect(jar.size === 0, "a cookie was set for an unknown class");
  });
  const joined = await check(`POST /api/join ${JOIN_CODE} → success, httpOnly cookie`, async () => {
    const r = await call<JoinData>("POST", API.join, { joinCode: JOIN_CODE, name: studentName });
    const data = expectOk(r);
    expect(data.returning === false, "returning should be false for a new name");
    expect(data.student.name === studentName, `name is ${data.student.name}`);
    const cookie = lastSetCookies.find((c) => c.startsWith("codey_student="));
    expect(cookie, `no codey_student cookie (Set-Cookie: ${JSON.stringify(lastSetCookies)})`);
    expect(/;\s*httponly/i.test(cookie), `cookie is not httpOnly: ${cookie.replace(/=[^;]+/, "=…")}`);
    if (BASE_URL.startsWith("https://")) expect(/;\s*secure/i.test(cookie), "cookie is not Secure over https");
    note(`class "${data.class.name}"`);
    return data;
  });
  if (!joined) return finish(started, "cannot continue without a student session");

  await check("POST /api/join rejoin with other casing → returning, same id", async () => {
    const data = expectOk(await call<JoinData>("POST", API.join, { joinCode: JOIN_CODE.toLowerCase(), name: studentName.toUpperCase() }));
    expect(data.returning === true, "returning should be true");
    expect(data.student.id === joined.student.id, `id changed: ${joined.student.id} → ${data.student.id}`);
  });

  // 4. Session
  await check("GET /api/student/session → loops, 3 problems, no solution leaks", async () => {
    const r = await call<StudentSessionData>("GET", API.studentSession);
    const data = expectOk(r);
    expect(data.student.id === joined.student.id, "session belongs to another student");
    expect(data.session, `${JOIN_CODE} has no active session`);
    expect(data.session.topic.id === "loops", `topic is ${data.session.topic.id}`);
    const ids = data.session.problems.map((p) => p.id).sort();
    expect(JSON.stringify(ids) === JSON.stringify([EXPLAIN, FACTORIAL, SUM].sort()), `problems are ${ids.join(", ")}`);
    for (const p of data.session.problems) {
      const source = bankProblem(p.id);
      expect(p.type === source.type, `${p.id} is ${p.type}, the bank says ${source.type}`);
      if (p.type === "blocks" && source.type === "blocks") {
        const expected = deriveVariables(source.solutionLines);
        expect(JSON.stringify(p.variables) === JSON.stringify(expected), `${p.id} variables ${JSON.stringify(p.variables)}, expected ${JSON.stringify(expected)}`);
      } else if (p.type === "explain" && source.type === "explain") {
        expect(JSON.stringify(p.codeLines) === JSON.stringify(source.codeLines), `${p.id} codeLines differ from the bank`);
      }
    }
    expectNoLeak(r, SESSION_WORDS);
  });

  // 5. Evaluations
  const evaluate = (problemId: string, lines: { text: string; blockId: string | null }[], addedBlockId: string | null) =>
    call<EvaluationData>("POST", API.evaluations, {
      problemId,
      kind: "blocks",
      code: lines.map((l) => l.text).join("\n"),
      lines,
      addedBlockId,
    });

  if (!generatorOk) {
    console.log("✗ POST /api/evaluations exact factorial skipped: the generator does not match the bank");
  } else {
    await check("POST /api/evaluations exact factorial → solved, no AI", async () => {
      const r = await evaluate(FACTORIAL, factorialProgram.lines, "f-print");
      const data = expectOk(r);
      expectNoLeak(r, RESPONSE_KEYS);
      expect(data.solved === true, `solved is ${data.solved}`);
      expect(data.blocks.every((b) => b.status === "ok"), `statuses ${JSON.stringify(data.blocks)}`);
      expect(data.hint === null, "unexpected hint");
      expect(r.ms < FAST_MS, `took ${fmt(r.ms)}, expected < ${fmt(FAST_MS)} without AI`);
      note(`request ${fmt(r.ms)}`);
    });
  }

  const forStatus = (data: EvaluationData) => data.blocks.find((b) => b.blockId === WRONG_FOR)?.status;
  const firstWrong = await check("POST /api/evaluations wrong sum range(1, n) → for incorrect (AI)", async () => {
    const r = await evaluate(SUM, wrongSumProgram.lines, WRONG_FOR);
    const data = expectOk(r);
    expectNoLeak(r, RESPONSE_KEYS);
    expect(data.solved === false, "solved should be false");
    expect(forStatus(data) === "incorrect", `for block is ${forStatus(data)} (${JSON.stringify(data.blocks)})`);
    expect(data.wrongStreak === 1, `wrongStreak is ${data.wrongStreak}, expected 1`);
    expect(data.hint === null, "unexpected hint");
    note(`AI call ${fmt(r.ms)}`);
    return { data, ms: r.ms };
  });

  await check("POST /api/evaluations same wrong program → from cache", async () => {
    const r = await evaluate(SUM, wrongSumProgram.lines, WRONG_FOR);
    const data = expectOk(r);
    expectNoLeak(r, RESPONSE_KEYS);
    expect(forStatus(data) === "incorrect" && data.solved === false, `got ${JSON.stringify(data)}`);
    if (firstWrong) {
      expect(JSON.stringify(data.blocks) === JSON.stringify(firstWrong.data.blocks), "statuses differ from the first evaluation");
      expect(data.wrongStreak === 2, `wrongStreak is ${data.wrongStreak}, expected 2`);
    }
    expect(r.ms < FAST_MS, `took ${fmt(r.ms)}, expected < ${fmt(FAST_MS)} from cache`);
    if (firstWrong) expect(r.ms < firstWrong.ms, `cache ${fmt(r.ms)} is not faster than the AI call ${fmt(firstWrong.ms)}`);
    note(`cache ${fmt(r.ms)} vs AI ${firstWrong ? fmt(firstWrong.ms) : "n/a"}`);
  });

  await check("POST /api/evaluations empty program → blocks []", async () => {
    const r = await evaluate(SUM, [], null);
    const data = expectOk(r);
    expect(Array.isArray(data.blocks) && data.blocks.length === 0, `blocks ${JSON.stringify(data.blocks)}`);
    expect(data.solved === false && data.hint === null, `got ${JSON.stringify(data)}`);
  });

  await check(`POST /api/evaluations ${NOT_IN_SESSION} (not in session) → 404`, async () => {
    expectFail(await evaluate(NOT_IN_SESSION, factorialProgram.lines, null), 404);
  });

  await check("POST /api/evaluations explain problem → 400", async () => {
    expectFail(await evaluate(EXPLAIN, factorialProgram.lines, null), 400);
  });

  // 6. Explanations
  const lineCount = explainProblem.codeLines.length;
  const explain = (explanations: string[]) => call<ExplanationData>("POST", API.explanations, { problemId: EXPLAIN, explanations });

  await check(`POST /api/explanations all blank → ${lineCount} lines, fixed feedback, no AI`, async () => {
    const r = await explain(Array(lineCount).fill(""));
    const data = expectOk(r);
    expectNoLeak(r, RESPONSE_KEYS);
    expect(data.lines.length === lineCount, `${data.lines.length} lines`);
    expect(
      data.lines.every((l, i) => l.index === i && l.rating === "wrong" && l.feedback === EMPTY_LINE_FEEDBACK),
      `got ${JSON.stringify(data.lines)}`,
    );
    expect(data.solved === false, "solved should be false");
    expect(r.ms < FAST_MS, `took ${fmt(r.ms)}, expected < ${fmt(FAST_MS)} without AI`);
  });

  await check("POST /api/explanations wrong number of lines → 400", async () => {
    const error = expectFail(await explain(goodExplanations.slice(0, lineCount - 1)), 400);
    note(`"${error}"`);
  });

  await check("POST /api/explanations good answers → rated per line (AI)", async () => {
    const r = await explain(goodExplanations);
    const data = expectOk(r);
    expectNoLeak(r, RESPONSE_KEYS);
    expect(data.lines.length === lineCount, `${data.lines.length} lines`);
    expect(
      data.lines.every((l, i) => l.index === i && ["correct", "partial", "wrong"].includes(l.rating) && l.feedback.trim().length > 0),
      `got ${JSON.stringify(data.lines)}`,
    );
    const ratings = data.lines.map((l) => l.rating).join(", ");
    note(`AI call ${fmt(r.ms)}; ratings [${ratings}]`);
    if (!data.solved) {
      const off = data.lines.filter((l) => l.rating !== "correct").map((l) => `line ${l.index}: ${l.rating} "${l.feedback}"`);
      warn(`not solved (${off.join("; ")})`);
    }
  });


  if (TEACHER_PIN) await teacherChecks();
  else console.log("\n(teacher side skipped: set SMOKE_TEACHER_PIN to run it)");

  finish(started);
}

function finish(started: number, abort?: string) {
  if (abort) {
    failures++;
    console.log(`✗ aborted: ${abort}`);
  }
  const total = fmt(Math.round(performance.now() - started));
  const summary = failures
    ? `✗ ${failures} check(s) failed`
    : `✓ all checks passed${warnings ? ` (${warnings} warning(s))` : ""}`;
  console.log(`\n${summary} in ${total} against ${BASE_URL}`);
  process.exitCode = failures ? 1 : 0;
}

main().catch((error) => {
  console.error("✗ smoke test crashed:", error);
  process.exitCode = 1;
});

// ------------------------------------------------------------------ teacher

async function teacherChecks() {
  console.log("\nTeacher side");
  const login = await check("POST /api/teacher/login → teacher cookie", async () => {
    expectOk(await call("POST", API.teacherLogin, { pin: TEACHER_PIN }));
    expect(jar.has("codey_teacher"), "no codey_teacher cookie");
    return true;
  });
  if (!login) return;

  await check("GET /api/topics → variables, conditionals, loops", async () => {
    const topics = expectOk(await call<TopicsData>("GET", API.topics));
    expect(topics.map((t) => t.id).join() === "variables,conditionals,loops", `got ${topics.map((t) => t.id)}`);
  });

  let allClasses: ClassesData = [];
  const sessionId = await check(`GET /api/classes → ${JOIN_CODE} with an active session`, async () => {
    allClasses = expectOk(await call<ClassesData>("GET", API.classes));
    const smoke = allClasses.find((c) => c.joinCode === JOIN_CODE);
    expect(smoke?.activeSession, `${JOIN_CODE} has no active session`);
    return smoke.activeSession.id;
  });
  if (!sessionId) return;

  await classKeyChecks(allClasses, sessionId);

  // Start from Loops (a previous run may have stopped on another topic).
  await call("POST", API.sessionTopic(sessionId), { topicId: "loops" });

  await check("GET heatmap → this run's student is active, every student listed", async () => {
    const heatmap = expectOk(await call<HeatmapData>("GET", API.heatmap(sessionId)));
    expect(heatmap.session.topic.id === "loops", `topic ${heatmap.session.topic.id}`);
    expect(heatmap.students.some((s) => s.name === studentName), "this run's student is missing from students");
    note(`${heatmap.activeStudents} active, ${heatmap.classHints.length} class hints so far`);
  });

  await check("POST class-hints with a solution line → 400", async () => {
    const leaking = sumProblem.solutionLines.find((l) => secretLines.includes(l.trim())) ?? sumProblem.solutionLines[2];
    expectFail(
      await call("POST", API.classHints(sessionId), { problemId: SUM, text: `Try this: ${leaking.trim()}`, source: "teacher" }),
      400,
    );
  });

  await check("POST class-hints/draft → AI draft without the solution", async () => {
    const r = await call<ClassHintDraftData>("POST", API.classHintDraft(sessionId), { problemId: SUM });
    const data = expectOk(r);
    expect(data.problemId === SUM && data.text.trim().length > 0, "empty draft");
    expectNoLeak(r, []);
    note(JSON.stringify(data.text));
  });

  const hintText = `(smoke ${runStamp}) Which numbers does your loop visit when n = 5?`;
  await check("POST class-hints → 201, the student sees it", async () => {
    const r = await call<SendClassHintData>("POST", API.classHints(sessionId), { problemId: SUM, text: hintText, source: "teacher" });
    expect(r.status === 201 && r.body?.success, `expected 201, got ${short(r)}`);
    const session = expectOk(await call<StudentSessionData>("GET", API.studentSession)).session;
    const sum = session?.problems.find((p) => p.id === SUM);
    expect(sum?.classHints.at(-1)?.text === hintText, "the student does not see the class hint");
  });

  const announcement = `(smoke ${runStamp}) Class ends in 5 minutes.`;
  await check("POST announcements → 201, the student sees it on top", async () => {
    const r = await call<SendAnnouncementData>("POST", API.announcements(sessionId), { text: announcement });
    expect(r.status === 201 && r.body?.success, `expected 201, got ${short(r)}`);
    const session = expectOk(await call<StudentSessionData>("GET", API.studentSession)).session;
    expect(session?.announcements[0]?.text === announcement, "the student does not see the announcement");
  });

  await check("POST topic conditionals → the class moves, the student follows", async () => {
    const summary = expectOk(await call<ChangeTopicData>("POST", API.sessionTopic(sessionId), { topicId: "conditionals" }));
    expect(summary.topic.id === "conditionals", `topic ${summary.topic.id}`);
    const session = expectOk(await call<StudentSessionData>("GET", API.studentSession)).session;
    expect(session?.topic.id === "conditionals", "student still on the old topic");
    expect(session.problems.length >= 1 && session.problems.every((p) => p.id.startsWith("conditionals-")), "student problems are not Conditionals");
    note(`${session.problems.length} Conditionals problems`);
  });

  await check("POST topic loops → back, no AI (problems already in the session)", async () => {
    const r = await call<ChangeTopicData>("POST", API.sessionTopic(sessionId), { topicId: "loops" });
    expect(expectOk(r).topic.id === "loops", "not back on Loops");
    if (r.ms > FAST_MS) warn(`slow for a switch without AI: ${fmt(r.ms)}`);
    const session = expectOk(await call<StudentSessionData>("GET", API.studentSession)).session;
    expect(session?.problems.map((p) => p.id).join() === [SUM, FACTORIAL, EXPLAIN].join(), "Loops problems changed");
  });
}

/**
 * A teacher without the admin PIN (lib/teacher/access.ts): SMOKE1's teacher
 * key (read from the admin class list) opens SMOKE1 and nothing else. Runs on
 * its own teacher cookie and puts the admin one back afterwards.
 */
async function classKeyChecks(allClasses: ClassesData, sessionId: string) {
  const smoke = allClasses.find((c) => c.joinCode === JOIN_CODE)!;
  const other = allClasses.find((c) => c.joinCode !== JOIN_CODE);
  const adminCookie = jar.get("codey_teacher");
  jar.delete("codey_teacher");
  try {
    await check("POST /api/teacher/class-login wrong key → 401", async () => {
      expectFail(await call("POST", API.teacherClassLogin, { joinCode: JOIN_CODE, key: "AAAA-AAAA" }), 401);
      expect(!jar.has("codey_teacher"), "a wrong key set a teacher cookie");
    });

    const loggedIn = await check(`POST /api/teacher/class-login ${JOIN_CODE} + its key → its teacher`, async () => {
      const data = expectOk(await call<{ classId: string }>("POST", API.teacherClassLogin, { joinCode: JOIN_CODE.toLowerCase(), key: smoke.teacherKey.toLowerCase() }));
      expect(data.classId === smoke.id, "another class id");
      expect(jar.has("codey_teacher"), "no codey_teacher cookie");
      return true;
    });
    if (!loggedIn) return;

    await check(`GET /api/classes with the key → only ${JOIN_CODE}`, async () => {
      const classes = expectOk(await call<ClassesData>("GET", API.classes));
      expect(classes.length === 1 && classes[0].id === smoke.id, `got ${classes.map((c) => c.joinCode)}`);
      expect(classes[0].teacherKey === smoke.teacherKey, "a different teacher key");
    });

    await check(`GET ${JOIN_CODE} heatmap with the key → 200`, async () => {
      expectOk(await call<HeatmapData>("GET", API.heatmap(sessionId)));
    });

    if (other) {
      await check(`another class (${other.joinCode}) with ${JOIN_CODE}'s key → 404`, async () => {
        expectFail(await call("GET", API.classStudents(other.id)), 404);
        if (other.activeSession) expectFail(await call("GET", API.heatmap(other.activeSession.id)), 404);
      });
    }
  } finally {
    if (adminCookie) jar.set("codey_teacher", adminCookie);
    else jar.delete("codey_teacher");
  }
}
