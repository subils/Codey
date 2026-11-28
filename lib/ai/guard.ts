/**
 * Anti-solution guard for hints (docs/PLAN.md: hints are checked
 * before they are sent; if they contain a solution line, they are discarded).
 *
 * Deterministic, no AI. The caller discards a leaking hint, regenerates it
 * once and, if it leaks again, gives no hint at all.
 *
 * It is deliberately strict: a false positive only costs a regenerated hint,
 * while a false negative shows the student part of the solution.
 */

/**
 * Solution lines that are only a keyword say nothing about the solution
 * ("you need an else" is a valid hint), so they never trigger the guard.
 */
const BARE_KEYWORDS = new Set(["else:", "pass", "break", "continue", "return", "try:", "finally:"]);

/**
 * Compact form used for the comparison: Unicode NFKC (fullwidth or styled
 * letters such as "ｒａｎｇｅ" become plain ASCII), lowercase, no whitespace (including
 * zero-width characters), no backticks (Markdown inline code) and every quote
 * (also typographic ones) written as `'`. Spacing or quote style in the hint
 * therefore cannot hide a solution line.
 */
export function compact(text: string): string {
  return text
    .normalize("NFKC")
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
    if (codeForms(line).some((form) => haystack.includes(form))) return index;
  }
  return null;
}

const OPERATOR = String.raw`(\*\*|//|\+|-|\*|/|%)`;
const ATOM = String.raw`((?:[a-z_]\w*(?:\([^()]*\))?|\d+(?:\.\d+)?|'[^']*'|\([^()]*\)))`;
const AUGMENTED = new RegExp(String.raw`^([a-z_]\w*)${OPERATOR}=${ATOM}$`);
const EXPANDED = new RegExp(String.raw`^([a-z_]\w*)=\1${OPERATOR}${ATOM}$`);

/**
 * Compact forms of a line that mean the same: the line itself and, for an
 * assignment with a single atom on the right, its augmented or expanded
 * twin (`total += i` ⇄ `total = total + i`). Same rule as
 * `lib/ai/normalize.ts`.
 */
export function codeForms(line: string): string[] {
  const form = compact(stripComment(line));
  const augmented = AUGMENTED.exec(form);
  if (augmented) return [form, `${augmented[1]}=${augmented[1]}${augmented[2]}${augmented[3]}`];
  const expanded = EXPANDED.exec(form);
  if (expanded) return [form, `${expanded[1]}${expanded[2]}=${expanded[3]}`];
  return [form];
}

/** True when `text` contains at least one line of the solution. */
export function leaksSolution(text: string, solutionLines: readonly string[]): boolean {
  return findLeakedSolutionLine(text, solutionLines) !== null;
}

// ---------------------------------------------------------------------------
// Fragments: the fix can leak without quoting a whole line ("your range
// should end at n+1"). These helpers extract the pieces of a solution line
// that would give the fix away.
// ---------------------------------------------------------------------------

const LEADING_KEYWORD = /^(for|while|if|elif|return)\b\s*/;
const ASSIGN_OR_COMPARE = /(?:==|!=|<=|>=|\+=|-=|\*=|\/=|%=|=|<|>)/;
/** Bare names and numbers are visible to the student anyway (fixed names). */
const BARE_TOKEN = /^(?:[a-z_][a-z0-9_]*|\d+(?:\.\d+)?)$/;
const MIN_FRAGMENT_LENGTH = 3;

/** Every `name(...)` call in `code`, with balanced parentheses. */
function calls(code: string): string[] {
  const found: string[] = [];
  const start = /[A-Za-z_][A-Za-z0-9_]*\(/g;
  let match: RegExpExecArray | null;
  while ((match = start.exec(code))) {
    let depth = 0;
    for (let i = match.index + match[0].length - 1; i < code.length; i++) {
      if (code[i] === "(") depth++;
      else if (code[i] === ")" && --depth === 0) {
        found.push(code.slice(match.index, i + 1));
        break;
      }
    }
  }
  return found;
}

/** Top-level arguments of a call such as `range(1, n + 1)`. */
function callArguments(call: string): string[] {
  const inner = call.slice(call.indexOf("(") + 1, -1);
  const args: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of inner) {
    if (char === "(" || char === "[") depth++;
    if (char === ")" || char === "]") depth--;
    if (char === "," && depth === 0) {
      args.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  args.push(current);
  return args;
}

/**
 * Pieces of a solution line that reveal the fix: the line without its
 * keyword, each call, each call argument and the right-hand side of an
 * assignment or comparison. Compacted, at least 3 characters, and never a
 * bare name or number.
 */
export function solutionFragments(line: string): string[] {
  const code = stripComment(line).trim().replace(/:$/, "");
  const body = code.replace(LEADING_KEYWORD, "");
  const pieces = [body, ...calls(code), ...calls(code).flatMap(callArguments)];

  const operator = ASSIGN_OR_COMPARE.exec(body);
  if (operator) pieces.push(body.slice(operator.index + operator[0].length));

  const fragments = pieces
    .map(compact)
    .filter((piece) => piece.length >= MIN_FRAGMENT_LENGTH && !BARE_TOKEN.test(piece));
  return [...new Set(fragments)];
}

/**
 * Returns the first fragment of `fixLines` (the solution lines the student
 * has wrong or missing) that appears in `text`, or `null`. Fragments that
 * appear in `visible` (the student's code and the statement) are ignored:
 * the student already sees them, so quoting them reveals nothing.
 */
export function findLeakedFragment(
  text: string,
  fixLines: readonly string[],
  visible: string,
): string | null {
  const haystack = compact(text);
  const seen = compact(visible);
  for (const line of fixLines) {
    for (const fragment of solutionFragments(line)) {
      if (!seen.includes(fragment) && haystack.includes(fragment)) return fragment;
    }
  }
  return null;
}
