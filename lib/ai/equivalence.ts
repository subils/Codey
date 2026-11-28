import { runProgram, type RunResult } from "@/lib/blockly/interpret";

/*
 * "If it works, it's right": a student program that prints exactly what the
 * reference solution prints counts as solved, even when it is written another
 * way (`if a < b: print(b) else: print(a)` for `if a > b: print(a) else:
 * print(b)`). Both run in Codey's own interpreter (lib/blockly/interpret.ts:
 * the closed blocks language, no Python, step limit).
 *
 * One run is not enough: `print("odd")` matches "Given n = 7, print odd or
 * even" by luck. So the given values of the statement ("Given a = 4 and
 * b = 9") are varied in BOTH programs (swapped, equal, bigger, smaller), and
 * the outputs must match on every variant the solution itself can run.
 *
 * Pure: no AI, no database.
 */

export type EquivalenceCheck = {
  equivalent: boolean;
  /** What both programs print with the statement's own values (for the AI prompt). */
  expected: RunResult;
  actual: RunResult;
};

/** `VAR = <whole number>` pairs written in the statement ("Given n = 7"). */
export function givenValues(statement: string): Record<string, number> {
  const given: Record<string, number> = {};
  for (const m of statement.matchAll(/\b([A-Za-z_]\w*)\s*=\s*(\d+)\b/g)) given[m[1]] = Number(m[2]);
  return given;
}

const MAX_VARIANTS = 10;

/**
 * Input variants for the given values that the solution assigns at the top
 * level: the original values first, then each one nudged up (and down when it
 * stays positive), all swapped round, all equal and all small.
 */
export function variants(given: Readonly<Record<string, number>>): Record<string, number>[] {
  const names = Object.keys(given);
  if (names.length === 0) return [{}];
  const base = { ...given };
  const list: Record<string, number>[] = [base];
  const push = (v: Record<string, number>) => {
    if (list.length >= MAX_VARIANTS) return;
    const key = names.map((n) => v[n]).join(",");
    if (!list.some((x) => names.map((n) => x[n]).join(",") === key)) list.push(v);
  };
  for (const n of names) push({ ...base, [n]: base[n] + 1 });
  for (const n of names) if (base[n] > 1) push({ ...base, [n]: base[n] - 1 });
  if (names.length > 1) {
    const reversed = [...names].reverse();
    push(Object.fromEntries(names.map((n, i) => [n, base[reversed[i]]])));
    const top = Math.max(...names.map((n) => base[n]));
    push(Object.fromEntries(names.map((n) => [n, top])));
  }
  for (const n of names) push({ ...base, [n]: base[n] + 3 });
  push(Object.fromEntries(names.map((n, i) => [n, 1 + i])));
  return list;
}

/** Given values the solution really assigns at the top level (`n = 7`), so varying them changes its input. */
function variedValues(statement: string, solutionLines: readonly string[]): Record<string, number> {
  const given = givenValues(statement);
  const assigned = new Set(
    solutionLines.flatMap((line) => {
      const m = /^([A-Za-z_]\w*) = \d+$/.exec(line);
      return m && !line.startsWith(" ") ? [m[1]] : [];
    }),
  );
  return Object.fromEntries(Object.entries(given).filter(([name]) => assigned.has(name)));
}

/**
 * True when the student's program prints the same as the solution for the
 * statement's values and for every variant of them the solution can run.
 */
export function checkEquivalence(
  statement: string,
  solutionLines: readonly string[],
  studentLines: readonly string[],
): EquivalenceCheck {
  const expected = runProgram(solutionLines);
  const actual = runProgram(studentLines);
  const result = (equivalent: boolean): EquivalenceCheck => ({ equivalent, expected, actual });

  if (!expected.ok || !actual.ok) return result(false);
  if (expected.output.join("\n") !== actual.output.join("\n")) return result(false);
  // A program that prints nothing cannot be told apart from an empty one.
  if (expected.output.length === 0) return result(false);

  for (const overrides of variants(variedValues(statement, solutionLines)).slice(1)) {
    const want = runProgram(solutionLines, overrides);
    if (!want.ok) continue; // the solution itself cannot run this variant (e.g. a division by zero)
    const got = runProgram(studentLines, overrides);
    if (!got.ok || got.output.join("\n") !== want.output.join("\n")) return result(false);
  }
  return result(true);
}

/** One line for the AI prompt describing a run. */
export function describeRun(run: RunResult): string {
  if (run.ok) return run.output.length > 0 ? run.output.map((line) => `  ${line}`).join("\n") : "  (prints nothing)";
  if (run.reason === "incomplete") return "  (does not run yet: it has an empty slot)";
  if (run.reason === "limit") return "  (does not finish: probably an endless loop)";
  return `  (stops with an error: ${run.message})`;
}
