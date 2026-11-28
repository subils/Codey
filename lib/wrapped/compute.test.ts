import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { BlockStatus, WrappedCopyOutput } from "@/lib/contracts";
import { compareStack, computeWrapped, formatDuration, type WrappedEvaluation, type WrappedInput } from "@/lib/wrapped/compute";
import { checkCopy, templateCopy, textProblem, type CopyContext } from "@/lib/wrapped/copy";
import { buildWrappedData } from "@/lib/wrapped/view";

const SUM = ["n = 5", "total = 0", "for i in range(1, n + 1):", "    total = total + i", "print(total)"];
const SUM_RANGE = ["n = 5", "total = 0", "for i in range(1, n):", "    total = total + i", "print(total)"];
const NEVER_LOOPS = ["n = 5", "for i in range(1, 1):", "    print(i)"];

const START = Date.parse("2026-11-28T15:00:00.000Z");
const at = (minutes: number) => new Date(START + minutes * 60_000).toISOString();

let counter = 0;
function blocks(studentId: string, minutes: number, lines: string[], statuses: BlockStatus[], solved = false): WrappedEvaluation {
  counter++;
  return {
    id: `e${String(counter).padStart(3, "0")}`,
    studentId,
    problemId: "sum",
    createdAt: at(minutes),
    solved,
    lines: lines.map((text, k) => ({ text, blockId: `${studentId}-${counter}-${k}` })),
    blockStatuses: statuses,
    ratings: null,
  };
}
const okAll = (n: number): BlockStatus[] => Array<BlockStatus>(n).fill("ok");
const wrongAt = (n: number, index: number): BlockStatus[] => okAll(n).map((s, i) => (i === index ? "incorrect" : s));

function input(): WrappedInput {
  counter = 0;
  return {
    session: { createdAt: at(0), closedAt: at(40) },
    problems: [
      { id: "sum", title: "Sum from 1 to n", type: "blocks", topicId: "loops", statement: "Given n = 5, compute the sum of all numbers from 1 to n and print it.", solutionLines: SUM, position: 1 },
      { id: "explain", title: "Adding up with range(n)", type: "explain", topicId: "loops", statement: "Explain each line.", solutionLines: [], position: 2 },
    ],
    students: [
      { id: "ana", name: "Ana Puig", simulated: false },
      { id: "pol", name: "Pol Roca", simulated: false },
      { id: "eva", name: "Eva Mas", simulated: false },
      { id: "leo", name: "Leo Park", simulated: false },
      { id: "absent", name: "Nil Bosch", simulated: false },
    ],
    evaluations: [
      // Ana and Pol: the same wrong program 30 s apart (telepathy).
      blocks("ana", 10, SUM_RANGE, wrongAt(5, 2)),
      { ...blocks("pol", 10.5, SUM_RANGE, wrongAt(5, 2)) },
      // Pol keeps trying and solves it on the 5th check (never gives up).
      blocks("pol", 12, SUM_RANGE, wrongAt(5, 2)),
      blocks("pol", 13, SUM_RANGE, wrongAt(5, 2)),
      blocks("pol", 14, SUM_RANGE, wrongAt(5, 2)),
      blocks("pol", 15, SUM, okAll(5), true),
      // Eva: a loop that never loops (blooper), then solves it at the very end.
      blocks("eva", 20, NEVER_LOOPS, ["ok", "incorrect", "unnecessary"]),
      blocks("eva", 21, NEVER_LOOPS, ["ok", "incorrect", "unnecessary"]),
      blocks("eva", 39, SUM, okAll(5), true),
      // Leo: solves it at once, then explains the code right.
      blocks("leo", 3, SUM, okAll(5), true),
      { id: "x1", studentId: "leo", problemId: "explain", createdAt: at(8), solved: true, lines: [], blockStatuses: null, ratings: ["correct", "correct", "correct"] },
    ],
    progress: [
      { studentId: "ana", problemId: "sum", solved: false, hintsShown: 0 },
      { studentId: "pol", problemId: "sum", solved: true, hintsShown: 1 },
      { studentId: "eva", problemId: "sum", solved: true, hintsShown: 0 },
      { studentId: "leo", problemId: "sum", solved: true, hintsShown: 0 },
      { studentId: "leo", problemId: "explain", solved: true, hintsShown: 0 },
    ],
    personalHints: [],
    diagnoses: [
      { studentId: "ana", code: "range_end_inclusive" },
      { studentId: "pol", code: "range_end_inclusive" },
      { studentId: "pol", code: "range_end_inclusive" },
      { studentId: "eva", code: "while_no_update" },
    ],
    catalog: [
      { code: "range_end_inclusive", concept: "range", description: "Thinks range includes the end number: that range(1, 5) goes up to 5, when it stops at 4.", topicId: "loops" },
      { code: "while_no_update", concept: "while", description: "Never updates the condition variable.", topicId: "loops" },
    ],
  };
}

describe("computeWrapped", () => {
  const data = input();
  const facts = computeWrapped(data);

  test("participants are the students who answered, sorted by name", () => {
    assert.deepEqual(facts.participants.map((p) => p.id), ["ana", "eva", "leo", "pol"]);
    assert.equal(facts.simulated, false);
  });

  test("numbers come from the evaluations", () => {
    assert.equal(facts.numbers.attempts, 11);
    assert.equal(facts.numbers.solved, 4);
    // Every wrong blocks check (Ana 1, Pol 4, Eva 2).
    assert.equal(facts.numbers.notYet, 7);
    // From the session start to the last answer (minute 39).
    assert.equal(facts.numbers.minutes, 39);
    assert.ok(facts.numbers.blocks > 0);
  });

  test("the kryptonite counts students, not diagnoses", () => {
    assert.equal(facts.kryptonite?.code, "range_end_inclusive");
    assert.equal(facts.kryptonite?.studentCount, 2);
  });

  test("telepathy finds the same wrong program, built separately", () => {
    assert.equal(facts.telepathy?.a, "ana");
    assert.equal(facts.telepathy?.b, "pol");
    assert.equal(facts.telepathy?.gapSeconds, 30);
    assert.equal(facts.telepathy?.silhouette.length, 5);
    assert.deepEqual(facts.telepathy?.silhouette.map((l) => l.indent), [0, 0, 0, 1, 0]);
  });

  test("a blooper never shows a line of the solution", () => {
    assert.equal(facts.bloopers.length, 1);
    assert.deepEqual(facts.bloopers[0].lines, NEVER_LOOPS);
  });

  test("awards are positive, one per student", () => {
    const byKind = Object.fromEntries(facts.awards.map((a) => [a.kind, a.studentId]));
    assert.equal(byKind.speedrunner, "leo");
    assert.equal(byKind.last_second_hero, "eva");
    assert.equal(byKind.never_gives_up, "pol");
    // Eva also qualifies (2 misses, no hints) but already has an award.
    assert.equal(byKind.comeback_kid, undefined);
    assert.equal(new Set(facts.awards.map((a) => a.studentId)).size, facts.awards.length);
  });

  test("superpower is the topic the class gets most right", () => {
    assert.equal(facts.superpower?.topicId, "loops");
    assert.equal(facts.superpower?.bestProblem?.problemId, "sum");
    assert.equal(facts.superpower?.bestProblem?.solved, 3);
  });

  test("no telepathy, kryptonite or blooper without data", () => {
    const empty = computeWrapped({ ...input(), evaluations: [], diagnoses: [] });
    assert.equal(empty.participants.length, 0);
    assert.equal(empty.telepathy, null);
    assert.equal(empty.kryptonite, null);
    assert.deepEqual(empty.bloopers, []);
  });
});

describe("helpers", () => {
  test("formatDuration", () => {
    assert.equal(formatDuration(48_000), "48 s");
    assert.equal(formatDuration(72_000), "1:12");
  });
  test("compareStack uses the fixed table", () => {
    assert.deepEqual(compareStack(1204), { meters: 12.04, comparedTo: "the school", taller: true });
    assert.equal(compareStack(10).taller, false);
  });
});

describe("copy checks", () => {
  const data = input();
  const facts = computeWrapped(data);
  const ctx: CopyContext = { facts, problems: data.problems, names: data.students.map((s) => s.name) };

  test("rejects numbers, names, refs and solution lines", () => {
    assert.equal(textProblem("You placed 300 blocks!", 120, ctx), "number");
    assert.equal(textProblem("Pol never gave up.", 120, ctx), "name");
    assert.equal(textProblem("Shout-out to s2.", 120, ctx), "ref");
    assert.equal(textProblem("Just write for i in range(1, n + 1):", 120, ctx), "solution");
    assert.equal(textProblem("Nobody typed a single line of code.", 120, ctx), null);
    assert.equal(textProblem("range(1, 5) stops at 4.", 120, ctx, { allowedNumbers: ["1", "5", "4"] }), null);
  });

  test("keeps valid AI texts and flags every fallback", () => {
    const output: WrappedCopyOutput = {
      numbersQuip: "Zero lines typed, all heart.",
      kryptoniteHeadline: "Your common nemesis: range",
      kryptoniteLine: "Half of you swore range(1, 5) reaches 5. It stops at 4.",
      bloopers: [{ id: "b1", comment: "A loop that never loops. Bold." }],
      telepathyQuip: "You placed 99 blocks the same way!",
      superpowerLine: "Loops are yours. Next class, we level up.",
      titles: [
        { ref: "s1", title: "Loop Whisperer" },
        { ref: "s2", title: "Loop Whisperer" },
        { ref: "s3", title: "Leo the Great" },
        { ref: "s4", title: "Hint Hunter" },
      ],
    };
    const copy = checkCopy(output, ctx);
    assert.equal(copy.numbersQuip.generic, false);
    assert.equal(copy.kryptoniteLine.generic, false);
    assert.equal(copy.telepathyQuip.generic, true, "invented number");
    assert.equal(copy.bloopers[0].comment.generic, false);
    assert.equal(copy.titles.ana.text, "Loop Whisperer");
    assert.equal(copy.titles.eva.generic, true, "duplicate title");
    assert.equal(copy.titles.leo.generic, true, "a name in the title");
    assert.equal(copy.titles.pol.generic, true, "a title that points at hints");
    const titles = Object.values(copy.titles).map((t) => t.text.toLowerCase());
    assert.equal(new Set(titles).size, titles.length, "titles stay unique");
  });

  test("the template copy is entirely generic", () => {
    const copy = templateCopy(ctx);
    assert.equal(copy.source, "template");
    assert.ok(Object.values(copy.titles).every((t) => t.generic));
  });
});

describe("buildWrappedData", () => {
  const data = input();
  const facts = computeWrapped(data);
  const ctx: CopyContext = { facts, problems: data.problems, names: data.students.map((s) => s.name) };
  const meta = { sessionId: "s", className: "1st B", closedAt: at(40), problems: data.problems };
  const control = { step: -1, finished: false, hideNames: false, revision: 0, blooperChoice: 0 };

  test("all nine cards when there is data, in order", () => {
    const view = buildWrappedData(facts, templateCopy(ctx), control, meta, { kind: "teacher" });
    assert.deepEqual(
      view.cards.map((c) => c.kind),
      ["intro", "numbers", "kryptonite", "blooper", "telepathy", "awards", "titles", "superpower", "photo"],
    );
    assert.equal(view.backstage?.bloopers.length, 1);
  });

  test("hidden names never leave the server; the student sees themselves", () => {
    const view = buildWrappedData(facts, templateCopy(ctx), { ...control, hideNames: true }, meta, { kind: "student", studentId: "eva" });
    const json = JSON.stringify(view);
    for (const name of ["Ana Puig", "Pol Roca", "Eva Mas", "Leo Park"]) assert.ok(!json.includes(name), name);
    const titles = view.cards.find((c) => c.kind === "titles");
    assert.ok(titles && titles.kind === "titles");
    assert.equal(titles.entries.filter((e) => e.person.you).length, 1);
    assert.equal(view.backstage, null);
    // The solution never travels in the Wrapped.
    assert.ok(!json.includes("range(1, n + 1)"));
  });

  test("a skipped blooper removes its card", () => {
    const view = buildWrappedData(facts, templateCopy(ctx), { ...control, blooperChoice: -1 }, meta, { kind: "teacher" });
    assert.ok(!view.cards.some((c) => c.kind === "blooper"));
  });
});
