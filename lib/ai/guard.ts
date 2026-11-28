/**
 * Anti-solution guard for hints (docs/PLAN.md: "Las pistas se comprueban
 * antes de enviarse: si contienen una línea de la solución, se descartan").
 *
 * Deterministic, no AI. The caller discards a leaking hint, regenerates it
 * once and, if it leaks again, gives no hint at all.
 *
 * It is deliberately strict: a false positive only costs a regenerated hint,
 * while a false negative shows the student part of the solution.
 */

/**
 * Solution lines that are only a keyword say nothing about the solution
 * ("usa un else" is a valid hint), so they never trigger the guard.
 */
const BARE_KEYWORDS = new Set(["else:", "pass", "break", "continue", "return", "try:", "finally:"]);

/**
 * Compact form used for the comparison: lowercase, no whitespace (including
 * zero-width characters), no backticks (Markdown inline code) and every quote
 * (also typographic ones) written as `'`. Spacing or quote style in the hint
 * therefore cannot hide a solution line.
 */
function compact(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s`​‌‍﻿]+/g, "")
    .replace(/["“”„‘’´]/g, "'");
}

/** Removes a `#` comment from a Python line, ignoring `#` inside strings. */
function stripComment(line: string): string {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === "\\") i++;
      else if (char === quote) quote = null;
    } else if (char === "'" || char === '"') {
      quote = char;
    } else if (char === "#") {
      return line.slice(0, i);
    }
  }
  return line;
}

/**
 * Returns the index of the first solution line that appears in `text`, or
 * `null` if the text does not reveal any line of the solution.
 */
export function findLeakedSolutionLine(
  text: string,
  solutionLines: readonly string[],
): number | null {
  const haystack = compact(text);

  for (const [index, line] of solutionLines.entries()) {
    const needle = compact(stripComment(line));
    // An empty needle is contained in every text: it would block every hint.
    // Short lines such as `i = 0` ARE checked: they are the ones that reveal
    // the initialization. A false positive only costs a regenerated hint.
    if (needle.length === 0 || BARE_KEYWORDS.has(needle)) continue;
    if (haystack.includes(needle)) return index;
  }
  return null;
}

/** True when `text` contains at least one line of the solution. */
export function leaksSolution(text: string, solutionLines: readonly string[]): boolean {
  return findLeakedSolutionLine(text, solutionLines) !== null;
}
