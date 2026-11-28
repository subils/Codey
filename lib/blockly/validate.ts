/*
 * Server-side check that a submitted program is something Codey's blocks can
 * produce (lib/blockly/generate.ts). The API receives plain text lines, so
 * without this a client could send free text — e.g. instructions aimed at
 * the AI evaluator — instead of code.
 *
 * Grammar (one statement per line, 4-space indentation, one level deeper at
 * most per line):
 *   pass | else:
 *   print(EXPR) | print(EXPR, EXPR)
 *   if EXPR: | while EXPR:
 *   for VAR in range(EXPR, EXPR):
 *   VAR = EXPR   (also += -= *= /=, accepted by the normalizer)
 * EXPR: numbers, ___ (empty slot), the problem's variables, short double-quoted
 * strings, + - * / // % == != < <= > >= and parentheses.
 *
 * Pure (no Blockly import): safe on the server and in scripts.
 */

export const MAX_STRING_LITERAL = 40;

export type ValidationResult = { ok: true } | { ok: false; index: number; reason: string };

const TOKEN =
  /\s*(?:(\d+)|(___)|("(?:[^"\\]|\\.)*")|([A-Za-z_]\w*)|(==|!=|<=|>=|\/\/|[-+*/%<>()]))/y;
const OPERATORS = new Set(["==", "!=", "<=", ">=", "<", ">", "+", "-", "*", "/", "//", "%"]);

/** True if `src` is a valid expression over the allowed variables. */
export function isValidExpression(src: string, variables: ReadonlySet<string>): boolean {
  const text = src.trim();
  if (!text) return false;
  TOKEN.lastIndex = 0;
  let depth = 0;
  let expectOperand = true;
  while (TOKEN.lastIndex < text.length) {
    if (/^\s*$/.test(text.slice(TOKEN.lastIndex))) break;
    const m = TOKEN.exec(text);
    if (!m) return false;
    const [, num, slot, str, ident, op] = m;
    if (num || slot || str || ident) {
      if (!expectOperand) return false;
      if (ident && !variables.has(ident)) return false;
      if (str && str.length - 2 > MAX_STRING_LITERAL) return false;
      expectOperand = false;
    } else if (op === "(") {
      if (!expectOperand) return false;
      depth++;
    } else if (op === ")") {
      if (expectOperand || depth === 0) return false;
      depth--;
    } else if (OPERATORS.has(op)) {
      if (expectOperand) return false;
      expectOperand = true;
    } else {
      return false;
    }
  }
  return depth === 0 && !expectOperand;
}

/** Splits on top-level commas (not inside parentheses or strings). */
function splitArgs(src: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let inString = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && depth === 0) {
      parts.push(src.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(src.slice(start));
  return parts;
}

function isValidStatement(body: string, vars: ReadonlySet<string>): boolean {
  let m: RegExpExecArray | null;
  if (body === "pass" || body === "else:") return true;
  if ((m = /^print\((.*)\)$/.exec(body))) {
    const args = splitArgs(m[1]);
    return args.length >= 1 && args.length <= 2 && args.every((a) => isValidExpression(a, vars));
  }
  if ((m = /^for ([A-Za-z_]\w*) in range\((.*)\):$/.exec(body))) {
    const args = splitArgs(m[2]);
    return vars.has(m[1]) && args.length === 2 && args.every((a) => isValidExpression(a, vars));
  }
  if ((m = /^(?:if|while) (.*):$/.exec(body))) return isValidExpression(m[1], vars);
  if ((m = /^([A-Za-z_]\w*) (?:=|\+=|-=|\*=|\/=) (.*)$/.exec(body))) {
    return vars.has(m[1]) && isValidExpression(m[2], vars);
  }
  return false;
}

/**
 * Validates every line. `variables` are the problem's fixed variable names
 * (deriveVariables on the solution).
 */
export function validateProgramLines(lines: readonly { text: string }[], variables: readonly string[]): ValidationResult {
  const vars = new Set(variables);
  let previousDepth = 0;
  for (const [index, { text }] of lines.entries()) {
    const indent = text.length - text.trimStart().length;
    const body = text.trim();
    if (indent % 4 !== 0 || /\t/.test(text)) return { ok: false, index, reason: "indentation" };
    const depth = indent / 4;
    if (depth > previousDepth + 1) return { ok: false, index, reason: "indentation" };
    if (!isValidStatement(body, vars)) return { ok: false, index, reason: "statement" };
    previousDepth = depth;
  }
  return { ok: true };
}
