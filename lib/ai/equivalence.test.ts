import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";

import { BankFile } from "../bank/schema";
import { runProgram } from "../blockly/interpret";

import { checkEquivalence, givenValues, variants } from "./equivalence";

/* Interpreter + "if it works, it's right" (npm test). No AI, no database. */

const bank = ["variables", "conditionals", "loops"].flatMap(
  (topic) =>
    BankFile.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "supabase", "bank", `${topic}.json`), "utf8")))
      .problems,
);
const blocks = bank.flatMap((p) => (p.type === "blocks" ? [p] : []));
const byId = (id: string) => {
  const p = blocks.find((b) => b.id === id);
  if (!p) throw new Error(`${id} not in the bank`);
  return p;
};

describe("runProgram", () => {
  test("Python arithmetic: / is a float, // floors, % takes the divisor's sign", () => {
    const run = runProgram(["a = 7", "b = 2", "print(a / b)", "print(a // b)", "print(a % b)", "print(6 / 2)"]);
    assert.deepEqual(run, { ok: true, output: ["3.5", "3", "1", "3.0"] });
  });

  test("if / else, while, for range and print with two values", () => {
    const run = runProgram([
      "n = 3",
      "total = 0",
      "for i in range(1, n + 1):",
      "    total = total + i",
      "while n > 0:",
      "    n -= 1",
      "if total == 6:",
      '    print("sum", total)',
      "else:",
      "    pass",
    ]);
    assert.deepEqual(run, { ok: true, output: ["sum 6"] });
  });

  test("an empty slot, a missing value and an endless loop do not run", () => {
    assert.equal(runProgram(["print(___)"]).ok, false);
    assert.deepEqual(runProgram(["print(x)"]).ok, false);
    const endless = runProgram(["n = 1", "while n > 0:", "    n = n + 1"]);
    assert.equal(endless.ok, false);
    assert.equal(!endless.ok && endless.reason, "limit");
  });

  test("overrides replace the statement's given values", () => {
    assert.deepEqual(runProgram(["n = 7", "print(n % 2)"], { n: 8 }), { ok: true, output: ["0"] });
  });
});

describe("every bank solution", () => {
  for (const p of blocks) {
    test(`${p.id} runs and is equivalent to itself`, () => {
      const run = runProgram(p.solutionLines);
      assert.equal(run.ok, true, `${p.id}: ${!run.ok ? run.message : ""}`);
      assert.equal(checkEquivalence(p.statement, p.solutionLines, p.solutionLines).equivalent, true);
    });
  }
});

describe("checkEquivalence", () => {
  test("a different but correct way is solved (the larger of two numbers)", () => {
    const p = byId("conditionals-max-two");
    const student = ["a = 4", "b = 9", "if a < b:", "    print(b)", "else:", "    print(a)"];
    assert.equal(checkEquivalence(p.statement, p.solutionLines, student).equivalent, true);
  });

  test("printing the answer by hand is not solved", () => {
    const p = byId("conditionals-even-odd");
    assert.equal(checkEquivalence(p.statement, p.solutionLines, ["n = 7", 'print("odd")']).equivalent, false);
  });

  test("a wrong range bound is not solved", () => {
    const p = byId("loops-sum-to-n");
    const student = ["n = 5", "total = 0", "for i in range(1, n):", "    total = total + i", "print(total)"];
    assert.equal(checkEquivalence(p.statement, p.solutionLines, student).equivalent, false);
  });

  test("x += 1 style and another loop shape are solved (sum to n with while)", () => {
    const p = byId("loops-sum-to-n");
    const student = ["n = 5", "total = 0", "i = 1", "while i <= n:", "    total += i", "    i += 1", "print(total)"];
    // `i` is a variable of the problem, so the student may use it freely.
    assert.equal(checkEquivalence(p.statement, p.solutionLines, student).equivalent, true);
  });

  test("an unfinished program is not solved", () => {
    const p = byId("conditionals-max-two");
    assert.equal(checkEquivalence(p.statement, p.solutionLines, ["a = 4", "b = 9", "if a < ___:", "    print(b)"]).equivalent, false);
  });

  test("given values and their variants", () => {
    assert.deepEqual(givenValues("Given a = 4 and b = 9, print the larger."), { a: 4, b: 9 });
    const list = variants({ a: 4, b: 9 });
    assert.deepEqual(list[0], { a: 4, b: 9 });
    assert.ok(list.some((v) => v.a === 9 && v.b === 4), "swapped");
    assert.ok(list.some((v) => v.a === v.b), "equal");
    assert.ok(list.length <= 10);
  });
});
