import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { deriveStudentState, type ClassHint, type HeatmapLine, type SessionProblem, type Topic } from "@/lib/contracts";
import { heatmapFixture } from "@/lib/contracts.fixtures";
import {
  HEAT_MAX_MIX,
  HEAT_MIN_MIX,
  classLineHeat,
  hardestLine,
  heatMix,
  hintCounts,
  hintsFor,
  humanizeCode,
  looksLikeExplain,
  previousTopic,
  problemTitleFor,
  readableText,
  sortStudents,
  stateCounts,
  studentLineHeat,
  studentView,
  studentsOfProblem,
  topicAverage,
  topicVerdict,
} from "@/lib/teacher/aggregate";

const line = (counts: Partial<HeatmapLine>): HeatmapLine => ({
  index: 0,
  text: "total = 0",
  correct: 0,
  wrong: 0,
  missing: 0,
  partial: 0,
  struggling: [],
  ...counts,
});

const problem = (id: string, position: number, topicId: SessionProblem["topicId"]): SessionProblem => ({
  id,
  type: "blocks",
  title: id,
  position,
  topicId,
});

const TOPICS: Topic[] = [
  { id: "variables", name: "Variables", position: 1 },
  { id: "conditionals", name: "Conditionals", position: 2 },
  { id: "loops", name: "Loops", position: 3 },
];

describe("heatMix", () => {
  test("maps 0 and 1 to the lightest and strongest tint", () => {
    assert.equal(heatMix(0), HEAT_MIN_MIX);
    assert.equal(heatMix(1), HEAT_MAX_MIX);
  });

  test("clamps shares outside 0–1", () => {
    assert.equal(heatMix(-2), HEAT_MIN_MIX);
    assert.equal(heatMix(3), HEAT_MAX_MIX);
  });
});

describe("classLineHeat", () => {
  test("is tomato with the share of wrong and partial answers", () => {
    const heat = classLineHeat(line({ correct: 10, wrong: 8, partial: 2 }));
    assert.equal(heat.tone, "wrong");
    assert.equal(heat.share, 0.5);
    assert.equal(heat.tried, 20);
  });

  test("is green with the share of right answers when nobody struggles", () => {
    const heat = classLineHeat(line({ correct: 15, missing: 5 }));
    assert.equal(heat.tone, "right");
    assert.equal(heat.share, 0.75);
    assert.equal(heat.missing, 5);
  });

  test("has no tone when nobody tried the problem", () => {
    assert.equal(classLineHeat(line({})).tone, "none");
  });

  test("has no tone when every student only misses the line", () => {
    assert.equal(classLineHeat(line({ missing: 4 })).tone, "none");
  });
});

describe("studentLineHeat", () => {
  test("is strong tomato for wrong, light tomato for partial and green for right", () => {
    assert.equal(studentLineHeat("wrong").tone, "wrong");
    assert.ok(studentLineHeat("wrong").share > studentLineHeat("partial").share);
    assert.equal(studentLineHeat("correct").tone, "right");
  });

  test("has no tone for missing or unknown lines", () => {
    assert.equal(studentLineHeat("missing").tone, "none");
    assert.equal(studentLineHeat(null).tone, "none");
  });
});

describe("hardestLine", () => {
  test("finds the range line of Sum from 1 to n (12 students)", () => {
    const sum = heatmapFixture.problems.find((p) => p.id === "loops-sum-to-n")!;
    const hardest = hardestLine(sum);
    assert.equal(hardest?.text, "for i in range(1, n + 1):");
    assert.equal(hardest?.struggling.length, 12);
  });

  test("is null when nobody struggles", () => {
    const easy = { ...heatmapFixture.problems[0], lines: [line({ correct: 3 })] };
    assert.equal(hardestLine(easy), null);
  });
});

describe("deriveStudentState", () => {
  const p = (attempted: boolean, solved: boolean, wrongStreak = 0) => ({ attempted, solved, wrongStreak });

  test("is not_started without attempts (and with no problems)", () => {
    assert.equal(deriveStudentState([p(false, false)]), "not_started");
    assert.equal(deriveStudentState([]), "not_started");
  });

  test("is solved when every problem is solved", () => {
    assert.equal(deriveStudentState([p(true, true), p(true, true)]), "solved");
  });

  test("is stuck with 3 wrong blocks in a row on an unsolved problem", () => {
    assert.equal(deriveStudentState([p(true, true), p(true, false, 3), p(false, false)]), "stuck");
  });

  test("is ahead with half the problems solved", () => {
    assert.equal(deriveStudentState([p(true, true), p(true, false, 1)]), "ahead");
  });

  test("is working otherwise", () => {
    assert.equal(deriveStudentState([p(true, false, 2), p(false, false), p(false, false)]), "working");
  });
});

describe("students", () => {
  test("sortStudents puts stuck first and not started last", () => {
    const sorted = sortStudents(heatmapFixture.students);
    assert.equal(sorted[0].state, "stuck");
    assert.equal(sorted.at(-1)?.state, "not_started");
    const firstNotStarted = sorted.findIndex((s) => s.state === "not_started");
    assert.ok(sorted.slice(firstNotStarted).every((s) => s.state === "not_started"));
  });

  test("sortStudents does not mutate its input", () => {
    const before = heatmapFixture.students.map((s) => s.id);
    sortStudents(heatmapFixture.students);
    assert.deepEqual(
      heatmapFixture.students.map((s) => s.id),
      before,
    );
  });

  test("stateCounts adds up to the whole class", () => {
    const counts = stateCounts(heatmapFixture.students);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    assert.equal(total, heatmapFixture.students.length);
    assert.equal(counts.not_started, 3);
    assert.equal(counts.stuck, 3);
  });

  test("studentView splits attempted and pending problems in session order", () => {
    const student = heatmapFixture.students.find((s) => s.name === "Pau J.")!;
    const view = studentView(heatmapFixture, student.id)!;
    assert.equal(view.attempted.length, heatmapFixture.problems.length);
    assert.equal(view.notAttempted.length, 0);
    const positions = view.attempted.map((v) => v.problem.position);
    assert.deepEqual(
      positions,
      [...positions].sort((a, b) => a - b),
    );
  });

  test("studentView lists every problem as pending for a student who has not started", () => {
    const student = heatmapFixture.students.find((s) => s.state === "not_started")!;
    const view = studentView(heatmapFixture, student.id)!;
    assert.equal(view.attempted.length, 0);
    assert.equal(view.notAttempted.length, heatmapFixture.problems.length);
    assert.equal(view.solvedCount, 0);
  });

  test("studentView is null for an unknown student", () => {
    assert.equal(studentView(heatmapFixture, "nobody"), null);
  });

  test("studentsOfProblem only lists students who tried it, unsolved first", () => {
    const rows = studentsOfProblem(heatmapFixture, "loops-sum-to-n");
    assert.equal(rows.length, 22);
    assert.equal(rows[0].student.state, "stuck");
    const firstSolved = rows.findIndex((r) => r.progress.solved);
    assert.ok(rows.slice(firstSolved).every((r) => r.progress.solved));
  });
});

describe("topics", () => {
  test("topicAverage keeps only the topic's problems, in order", () => {
    const loops = topicAverage(heatmapFixture, "loops");
    assert.deepEqual(
      loops.problems.map((p) => p.id),
      ["loops-sum-to-n", "loops-multiplication-table", "loops-explain-accumulator"],
    );
    assert.ok(loops.solvedShare > 0 && loops.solvedShare < 1);
  });

  test("topicAverage of a topic without problems is empty", () => {
    const variables = topicAverage(heatmapFixture, "variables");
    assert.equal(variables.problems.length, 0);
    assert.equal(variables.attempted, 0);
    assert.equal(variables.solvedShare, 0);
  });

  test("previousTopic is the last other topic introduced in the session", () => {
    const problems = [problem("a", 1, "variables"), problem("b", 2, "conditionals"), problem("c", 3, "loops")];
    assert.equal(previousTopic(problems, "loops"), "conditionals");
    // Back to an earlier topic: the one the class just left.
    assert.equal(previousTopic(problems, "conditionals"), "loops");
  });

  test("previousTopic reads the session order, not the array order", () => {
    const problems = [problem("c", 3, "loops"), problem("a", 1, "conditionals")];
    assert.equal(previousTopic(problems, "loops"), "conditionals");
  });

  test("previousTopic is null when the session only has the current topic", () => {
    assert.equal(previousTopic([problem("a", 1, "loops")], "loops"), null);
    assert.equal(previousTopic([], "loops"), null);
  });

  test("topicVerdict compares course positions", () => {
    assert.equal(topicVerdict("conditionals", "conditionals", TOPICS), "stay");
    assert.equal(topicVerdict("conditionals", "loops", TOPICS), "advance");
    assert.equal(topicVerdict("conditionals", "variables", TOPICS), "review");
  });

  test("topicVerdict is null when the topics are not loaded", () => {
    assert.equal(topicVerdict("loops", "variables", []), null);
  });
});

describe("heat scale", () => {
  test("a line everybody gets right is the full colour", () => {
    assert.equal(heatMix(1), 100);
  });

  test("grows with the share and lifts the middle", () => {
    assert.ok(heatMix(0.25) < heatMix(0.5) && heatMix(0.5) < heatMix(0.75));
    assert.ok(heatMix(0.5) > (HEAT_MIN_MIX + HEAT_MAX_MIX) / 2);
  });

  test("one student's right or wrong line is the full colour", () => {
    assert.equal(heatMix(studentLineHeat("correct").share), 100);
    assert.equal(heatMix(studentLineHeat("wrong").share), 100);
  });
});

describe("hints", () => {
  const hint = (id: string, problemId: string, studentId: string | null): ClassHint => ({
    id,
    problemId,
    studentId,
    text: "Say every value out loud.",
    source: "teacher",
    createdAt: "2026-11-28T16:00:00.000Z",
  });
  const hints = [hint("1", "p1", null), hint("2", "p1", "s1"), hint("3", "p2", "s1"), hint("4", "p2", "s2")];

  test("hintsFor filters by problem and audience", () => {
    assert.deepEqual(hintsFor(hints, { problemId: "p1" }).map((h) => h.id), ["1", "2"]);
    assert.deepEqual(hintsFor(hints, { studentId: null }).map((h) => h.id), ["1"]);
    assert.deepEqual(hintsFor(hints, { studentId: "s1" }).map((h) => h.id), ["2", "3"]);
    assert.deepEqual(hintsFor(hints, { problemId: "p2", studentId: "s2" }).map((h) => h.id), ["4"]);
  });

  test("hintCounts splits class-wide and personal", () => {
    assert.deepEqual(hintCounts(hints), { classWide: 1, personal: 3 });
  });
});

describe("readable AI text", () => {
  const problems = [{ id: "loops-sum-to-n", title: "Sum from 1 to n" }];

  test("humanizeCode turns codes into words", () => {
    assert.equal(humanizeCode("if_body_indentation"), "If body indentation");
    assert.equal(humanizeCode("range"), "Range");
  });

  test("problemTitleFor uses the session title, else words from the id", () => {
    assert.equal(problemTitleFor("loops-sum-to-n", problems), "Sum from 1 to n");
    assert.equal(problemTitleFor("variables-explain-distance", problems), "Distance");
    assert.equal(problemTitleFor("conditionals-pass-or-fail", problems), "Pass or fail");
  });

  test("looksLikeExplain reads the bank id", () => {
    assert.ok(looksLikeExplain("variables-explain-distance"));
    assert.ok(!looksLikeExplain("loops-sum-to-n"));
  });

  test("readableText replaces known codes and problem ids, not Python", () => {
    const codes = new Map([["if_body_indentation", "if body indentation"]]);
    assert.equal(
      readableText("Most fail if_body_indentation in loops-sum-to-n; keep total = 0 and max_value.", { codes, problems }),
      "Most fail if body indentation in “Sum from 1 to n”; keep total = 0 and max_value.",
    );
    assert.equal(readableText("Try `variables-explain-distance`.", { codes, problems }), "Try “Distance”.");
  });
});
