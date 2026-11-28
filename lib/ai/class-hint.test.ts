import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { buildClassHintPrompt, checkClassHint, MAX_DRAFT_LENGTH, type ClassHintInput } from "./class-hint";

/* Pure checks of the class-wide hint draft (npm test). No AI, no database. */

const line = (wrong: number, missing = 0) => ({ wrong, missing, partial: 0, correct: 25 - wrong - missing });

const sumToN: ClassHintInput = {
  audience: "class",
  type: "blocks",
  statement: "Given n = 5, compute the sum of all numbers from 1 to n (1 + 2 + 3 + 4 + 5) and print it.",
  codeLines: ["n = 5", "total = 0", "for i in range(1, n + 1):", "    total = total + i", "print(total)"],
  referenceExplanations: [],
  lines: [line(0), line(6), line(12), line(0, 3), line(0, 3)],
  attempted: 25,
  misconceptions: [{ code: "range_end_inclusive", description: "Thinks range(a, b) includes b.", studentCount: 12 }],
  previousHints: [],
};

const explain: ClassHintInput = {
  audience: "class",
  type: "explain",
  statement: "Explain what this program does, line by line.",
  codeLines: ["n = 4", "total = 0", "for i in range(n):", "    total = total + i", "print(total)"],
  referenceExplanations: [
    "Stores 4 in n.",
    "Starts the total at zero.",
    "Repeats the loop with i taking the values 0, 1, 2 and 3.",
    "Adds the current value of i to the total.",
    "Shows the final total.",
  ],
  lines: [line(0), line(0), line(9), line(4), line(0)],
  attempted: 20,
  misconceptions: [],
  previousHints: [],
};

const check = (text: string, input: ClassHintInput) => checkClassHint({ text }, input);

describe("checkClassHint", () => {
  test("accepts a guiding question", () => {
    assert.deepEqual(check("Which numbers does range give you: does it reach the stop value?", sumToN), {
      ok: true,
      text: "Which numbers does range give you: does it reach the stop value?",
    });
  });

  test("rejects a whole solution line", () => {
    assert.deepEqual(check("Write for i in range(1, n + 1): and you are done.", sumToN), { ok: false, reason: "leak" });
  });

  test("rejects the fix as a fragment of a line the class gets wrong", () => {
    assert.deepEqual(check("Your range should be range(1,n+1).", sumToN), { ok: false, reason: "leak" });
  });

  test("allows a line students already read in the statement", () => {
    assert.equal(check("Start from n = 5 and check every number your loop visits.", sumToN).ok, true);
  });

  test("rejects empty and too long drafts", () => {
    assert.deepEqual(check("   ", sumToN), { ok: false, reason: "invalid" });
    assert.deepEqual(check("x".repeat(MAX_DRAFT_LENGTH + 1), sumToN), { ok: false, reason: "invalid" });
  });

  test("explain: quoting the visible code is fine, copying a reference explanation is not", () => {
    assert.equal(check("Look again at for i in range(n): which value does i take first?", explain).ok, true);
    assert.deepEqual(check("Hint: Repeats the loop with i taking the values 0, 1, 2 and 3.", explain), {
      ok: false,
      reason: "leak",
    });
  });
});

describe("buildClassHintPrompt", () => {
  test("shows where the class struggles and adds the retry note", () => {
    const { user } = buildClassHintPrompt(sumToN, "leak");
    assert.match(user, /2: for i in range\(1, n \+ 1\): · 48% struggling \(12 wrong/);
    assert.match(user, /Thinks range\(a, b\) includes b\. \(12 students\)/);
    assert.match(user, /previous draft revealed part of the answer/);
  });

  test("never sends student names or misconception codes to the model", () => {
    const { user } = buildClassHintPrompt(sumToN);
    assert.doesNotMatch(user, /range_end_inclusive/);
  });
});
