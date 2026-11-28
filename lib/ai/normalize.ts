import { createHash } from "node:crypto";

/**
 * Normalization of Python programs for the deterministic shortcut and the
 * evaluation cache (docs/PLAN.md, "Cómo se evalúa un programa de bloques").
 *
 * Goal: two programs that only differ in formatting produce the same
 * normalized form, and two programs that differ in meaning never do.
 * A false negative only costs one extra AI call; a false positive would mark
 * a wrong program as solved, so every rule here must preserve semantics.
 *
 * Variable names are NOT renamed: they are fixed by the problem (PLAN.md,
 * "Nombres de variables"), so every student generates the same names.
 */

/** Characters around which whitespace never changes the meaning. */
const PUNCTUATION = new Set("()[]{},:;=+-*/%<>!&|^~.@");

const isWhitespace = (char: string) => char === " " || char === "\t";

/**
 * Normalizes the body of a line (no leading indentation):
 * - strips `#` comments outside strings;
 * - removes whitespace next to punctuation and collapses the rest to one
 *   space, so `range(1,n+1)` and `range(1, n + 1)` are equal but
 *   `not x` never becomes `notx`;
 * - writes string literals with single quotes when that is unambiguous
 *   (Blockly uses single quotes; the bank may use double quotes).
 */
function normalizeBody(body: string): string {
  let out = "";
  let pendingSpace = false;
  let i = 0;

  const append = (piece: string) => {
    if (pendingSpace && out.length > 0) {
      const prev = out[out.length - 1];
      if (!PUNCTUATION.has(prev) && !PUNCTUATION.has(piece[0])) out += " ";
    }
    pendingSpace = false;
    out += piece;
  };

  while (i < body.length) {
    const char = body[i];

    if (char === "#") break;

    if (char === "'" || char === '"') {
      let j = i + 1;
      while (j < body.length && body[j] !== char) {
        if (body[j] === "\\") j++;
        j++;
      }
      const content = body.slice(i + 1, j);
      const canonical =
        !content.includes("'") && !content.includes('"') && !content.includes("\\")
          ? `'${content}'`
          : body.slice(i, j + 1);
      append(canonical);
      i = j + 1;
      continue;
    }

    if (isWhitespace(char)) {
      pendingSpace = true;
      i++;
      continue;
    }

    append(char);
    i++;
  }

  return out;
}

function indentWidth(line: string): number {
  let width = 0;
  for (const char of line) {
    if (char === " ") width += 1;
    else if (char === "\t") width += 4;
    else break;
  }
  return width;
}

/**
 * Normalizes a whole program: drops blank and comment-only lines, normalizes
 * each line body and rewrites indentation as 4 spaces per level. The indent
 * unit is the smallest indentation used in the program, so code indented
 * with 2 spaces (Blockly's default) matches the bank's 4-space solutions.
 */
export function normalizeProgram(lines: readonly string[]): string[] {
  const parsed = lines
    .map((line) => ({ width: indentWidth(line), body: normalizeBody(line.trim()) }))
    .filter((line) => line.body.length > 0);

  const indents = parsed.map((line) => line.width).filter((width) => width > 0);
  const unit = indents.length > 0 ? Math.min(...indents) : 4;

  return parsed.map(
    (line) => "    ".repeat(Math.round(line.width / unit)) + line.body,
  );
}

/** Same normalized program ⇒ same hash. Key of `evaluation_cache`. */
export function codeHash(lines: readonly string[]): string {
  return createHash("sha256").update(normalizeProgram(lines).join("\n")).digest("hex");
}

/** True when the student's program is, after normalization, the solution. */
export function isExactMatch(
  studentLines: readonly string[],
  solutionLines: readonly string[],
): boolean {
  const student = normalizeProgram(studentLines);
  const solution = normalizeProgram(solutionLines);
  return (
    student.length === solution.length &&
    student.every((line, index) => line === solution[index])
  );
}
