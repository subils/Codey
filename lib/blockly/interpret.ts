/*
 * A tiny interpreter for the closed language Codey's blocks produce (the
 * grammar of lib/blockly/validate.ts): assignments (= += -= *= /=), print
 * with one or two values, if / else, while, for … in range(…), pass, numbers,
 * double-quoted strings, the problem's variables, + - * / // % == != < <= >
 * >= and parentheses. Nothing else exists here: no calls besides print and
 * range, no imports, no attribute access, no I/O.
 *
 * It does NOT run Python. It evaluates a program that already passed
 * validateProgramLines(), with a step limit, only to compare what it prints
 * with what the reference solution prints (lib/ai/equivalence.ts). Python
 * semantics where they matter for the bank: `/` gives a float, `//` floors,
 * `%` takes the sign of the divisor, floats print as Python does (`3.0`),
 * comparisons give True/False, `print(a, b)` joins with one space.
 *
 * Pure: safe on the server, in scripts and in tests.
 */

export type RunResult =
  | { ok: true; output: string[] }
  | { ok: false; reason: "incomplete" | "error" | "limit"; message: string };

/** Values: Python int, float, str or bool. */
type Value = { t: "int"; v: number } | { t: "float"; v: number } | { t: "str"; v: string } | { t: "bool"; v: boolean };

const MAX_STEPS = 20_000;
const MAX_OUTPUT_LINES = 500;

class Stop extends Error {
  constructor(
    public readonly reason: "incomplete" | "error" | "limit",
    message: string,
  ) {
    super(message);
  }
}

// ------------------------------------------------------------------ expressions

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|(___)|("(?:[^"\\]|\\.)*")|([A-Za-z_]\w*)|(==|!=|<=|>=|\/\/|[-+*/%<>(),]))/y;

type Token = { kind: "num" | "slot" | "str" | "name" | "op"; text: string };

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < src.length) {
    if (/^\s*$/.test(src.slice(TOKEN.lastIndex))) break;
    const m = TOKEN.exec(src);
    if (!m) throw new Stop("error", `cannot read "${src}"`);
    const [, num, slot, str, name, op] = m;
    if (num) tokens.push({ kind: "num", text: num });
    else if (slot) tokens.push({ kind: "slot", text: slot });
    else if (str) tokens.push({ kind: "str", text: str });
    else if (name) tokens.push({ kind: "name", text: name });
    else tokens.push({ kind: "op", text: op });
  }
  return tokens;
}

type Expr =
  | { k: "lit"; value: Value }
  | { k: "slot" }
  | { k: "var"; name: string }
  | { k: "bin"; op: string; left: Expr; right: Expr }
  | { k: "cmp"; ops: string[]; operands: Expr[] };

const COMPARE = new Set(["==", "!=", "<", "<=", ">", ">="]);

function unquote(literal: string): string {
  return literal.slice(1, -1).replace(/\\(.)/g, (_, c: string) => (c === "n" ? "\n" : c === "t" ? "\t" : c));
}

/** Recursive descent with Python precedence: comparison < + - < * / // %. */
function parseExpression(src: string): Expr {
  const tokens = tokenize(src);
  let i = 0;
  const peek = () => tokens[i];
  const take = () => tokens[i++];

  function atom(): Expr {
    const t = take();
    if (!t) throw new Stop("error", "unexpected end of expression");
    if (t.kind === "num") {
      return { k: "lit", value: t.text.includes(".") ? { t: "float", v: Number(t.text) } : { t: "int", v: Number(t.text) } };
    }
    if (t.kind === "slot") return { k: "slot" };
    if (t.kind === "str") return { k: "lit", value: { t: "str", v: unquote(t.text) } };
    if (t.kind === "name") {
      if (t.text === "True" || t.text === "False") return { k: "lit", value: { t: "bool", v: t.text === "True" } };
      return { k: "var", name: t.text };
    }
    if (t.text === "(") {
      const inner = comparison();
      if (take()?.text !== ")") throw new Stop("error", "missing )");
      return inner;
    }
    if (t.text === "-") return { k: "bin", op: "-", left: { k: "lit", value: { t: "int", v: 0 } }, right: atom() };
    throw new Stop("error", `unexpected "${t.text}"`);
  }
  function term(): Expr {
    let left = atom();
    while (peek()?.kind === "op" && ["*", "/", "//", "%"].includes(peek().text)) {
      const op = take().text;
      left = { k: "bin", op, left, right: atom() };
    }
    return left;
  }
  function sum(): Expr {
    let left = term();
    while (peek()?.kind === "op" && ["+", "-"].includes(peek().text)) {
      const op = take().text;
      left = { k: "bin", op, left, right: term() };
    }
    return left;
  }
  function comparison(): Expr {
    const first = sum();
    const ops: string[] = [];
    const operands: Expr[] = [first];
    while (peek()?.kind === "op" && COMPARE.has(peek().text)) {
      ops.push(take().text);
      operands.push(sum());
    }
    return ops.length === 0 ? first : { k: "cmp", ops, operands };
  }

  const expr = comparison();
  if (i !== tokens.length) throw new Stop("error", `unexpected "${tokens[i].text}"`);
  return expr;
}

const isNumber = (v: Value): v is { t: "int" | "float"; v: number } | { t: "bool"; v: boolean } =>
  v.t === "int" || v.t === "float" || v.t === "bool";
const num = (v: Value): number => (v.t === "bool" ? (v.v ? 1 : 0) : (v.v as number));
const numeric = (n: number, float: boolean): Value => (float ? { t: "float", v: n } : { t: "int", v: n });

function binary(op: string, a: Value, b: Value): Value {
  if (a.t === "str" || b.t === "str") {
    if (op === "+" && a.t === "str" && b.t === "str") return { t: "str", v: a.v + b.v };
    if (op === "*" && a.t === "str" && (b.t === "int" || b.t === "bool")) return { t: "str", v: a.v.repeat(Math.max(0, num(b))) };
    if (op === "*" && b.t === "str" && (a.t === "int" || a.t === "bool")) return { t: "str", v: b.v.repeat(Math.max(0, num(a))) };
    throw new Stop("error", `cannot use ${op} with text`);
  }
  if (!isNumber(a) || !isNumber(b)) throw new Stop("error", "bad operands");
  const x = num(a);
  const y = num(b);
  const float = a.t === "float" || b.t === "float";
  switch (op) {
    case "+":
      return numeric(x + y, float);
    case "-":
      return numeric(x - y, float);
    case "*":
      return numeric(x * y, float);
    case "/":
      if (y === 0) throw new Stop("error", "division by zero");
      return { t: "float", v: x / y };
    case "//":
      if (y === 0) throw new Stop("error", "division by zero");
      return numeric(Math.floor(x / y), float);
    case "%": {
      if (y === 0) throw new Stop("error", "modulo by zero");
      const r = x - y * Math.floor(x / y);
      return numeric(r, float);
    }
  }
  throw new Stop("error", `unknown operator ${op}`);
}

function compare(op: string, a: Value, b: Value): boolean {
  if (op === "==" || op === "!=") {
    let equal: boolean;
    if (a.t === "str" || b.t === "str") equal = a.t === b.t && a.v === b.v;
    else equal = num(a) === num(b);
    return op === "==" ? equal : !equal;
  }
  if (a.t === "str" && b.t === "str") {
    const c = a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
    return op === "<" ? c < 0 : op === "<=" ? c <= 0 : op === ">" ? c > 0 : c >= 0;
  }
  if (a.t === "str" || b.t === "str") throw new Stop("error", "cannot compare text with a number");
  const x = num(a);
  const y = num(b);
  return op === "<" ? x < y : op === "<=" ? x <= y : op === ">" ? x > y : x >= y;
}

function evaluate(expr: Expr, vars: Map<string, Value>): Value {
  switch (expr.k) {
    case "lit":
      return expr.value;
    case "slot":
      throw new Stop("incomplete", "an empty slot");
    case "var": {
      const value = vars.get(expr.name);
      if (!value) throw new Stop("error", `${expr.name} is used before it has a value`);
      return value;
    }
    case "bin":
      return binary(expr.op, evaluate(expr.left, vars), evaluate(expr.right, vars));
    case "cmp": {
      let left = evaluate(expr.operands[0], vars);
      for (let i = 0; i < expr.ops.length; i++) {
        const right = evaluate(expr.operands[i + 1], vars);
        if (!compare(expr.ops[i], left, right)) return { t: "bool", v: false };
        left = right;
      }
      return { t: "bool", v: true };
    }
  }
}

function truthy(v: Value): boolean {
  return v.t === "str" ? v.v.length > 0 : num(v) !== 0;
}

/** Python's str() for the values this language has. */
export function formatValue(v: Value): string {
  switch (v.t) {
    case "str":
      return v.v;
    case "bool":
      return v.v ? "True" : "False";
    case "int":
      return String(v.v);
    case "float":
      if (!Number.isFinite(v.v)) return v.v > 0 ? "inf" : "-inf";
      return Number.isInteger(v.v) && Math.abs(v.v) < 1e16 ? `${v.v}.0` : String(v.v);
  }
}

// ------------------------------------------------------------------ statements

type Stmt =
  | { k: "pass" }
  | { k: "print"; args: Expr[] }
  | { k: "assign"; name: string; op: string; value: Expr; literal: boolean; topLevel: boolean }
  | { k: "if"; test: Expr; body: Stmt[]; orelse: Stmt[] | null }
  | { k: "while"; test: Expr; body: Stmt[] }
  | { k: "for"; name: string; args: Expr[]; body: Stmt[] };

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
  return parts.map((p) => p.trim()).filter((p) => p.length > 0);
}

type Line = { depth: number; body: string };

/** Lines → statement tree by indentation (4 spaces per level). */
function parseProgram(lines: readonly string[]): Stmt[] {
  const items: Line[] = lines
    .filter((text) => text.trim().length > 0)
    .map((text) => {
      const indent = text.length - text.trimStart().length;
      return { depth: Math.floor(indent / 4), body: text.trim() };
    });
  let i = 0;

  function block(depth: number): Stmt[] {
    const out: Stmt[] = [];
    while (i < items.length && items[i].depth >= depth) {
      if (items[i].depth > depth) throw new Stop("error", "unexpected indentation");
      const { body } = items[i++];
      if (body === "else:") {
        const last = out[out.length - 1];
        if (!last || last.k !== "if" || last.orelse) throw new Stop("error", "else without if");
        last.orelse = block(depth + 1);
        continue;
      }
      out.push(statement(body, depth));
    }
    return out;
  }

  function statement(body: string, depth: number): Stmt {
    let m: RegExpExecArray | null;
    if (body === "pass") return { k: "pass" };
    if ((m = /^print\((.*)\)$/.exec(body))) return { k: "print", args: splitArgs(m[1]).map(parseExpression) };
    if ((m = /^for ([A-Za-z_]\w*) in range\((.*)\):$/.exec(body))) {
      return { k: "for", name: m[1], args: splitArgs(m[2]).map(parseExpression), body: block(depth + 1) };
    }
    if ((m = /^if (.*):$/.exec(body))) return { k: "if", test: parseExpression(m[1]), body: block(depth + 1), orelse: null };
    if ((m = /^while (.*):$/.exec(body))) return { k: "while", test: parseExpression(m[1]), body: block(depth + 1) };
    if ((m = /^([A-Za-z_]\w*) (=|\+=|-=|\*=|\/=) (.*)$/.exec(body))) {
      return {
        k: "assign",
        name: m[1],
        op: m[2],
        value: parseExpression(m[3]),
        literal: m[2] === "=" && /^\d+$/.test(m[3].trim()),
        topLevel: depth === 0,
      };
    }
    throw new Stop("error", `cannot read "${body}"`);
  }

  const program = block(0);
  if (i < items.length) throw new Stop("error", "unexpected indentation");
  return program;
}

/**
 * Runs a program (lines as generated by the blocks, 4-space indentation).
 * `overrides`: replaces the literal of top-level `VAR = <number>` lines for
 * those variables (the "given" values of the statement), so the same program
 * can be tried with other inputs.
 */
export function runProgram(lines: readonly string[], overrides: Readonly<Record<string, number>> = {}): RunResult {
  const output: string[] = [];
  const vars = new Map<string, Value>();
  let steps = 0;

  const tick = () => {
    if (++steps > MAX_STEPS) throw new Stop("limit", "too many steps (an endless loop?)");
  };

  function exec(stmts: readonly Stmt[]) {
    for (const s of stmts) {
      tick();
      switch (s.k) {
        case "pass":
          break;
        case "print":
          if (output.length >= MAX_OUTPUT_LINES) throw new Stop("limit", "too much output");
          output.push(s.args.map((a) => formatValue(evaluate(a, vars))).join(" "));
          break;
        case "assign": {
          let value =
            s.literal && s.topLevel && s.name in overrides
              ? ({ t: "int", v: overrides[s.name] } as Value)
              : evaluate(s.value, vars);
          if (s.op !== "=") {
            const current = vars.get(s.name);
            if (!current) throw new Stop("error", `${s.name} is used before it has a value`);
            value = binary(s.op[0], current, value);
          }
          vars.set(s.name, value);
          break;
        }
        case "if":
          if (truthy(evaluate(s.test, vars))) exec(s.body);
          else if (s.orelse) exec(s.orelse);
          break;
        case "while":
          while (truthy(evaluate(s.test, vars))) {
            tick();
            exec(s.body);
          }
          break;
        case "for": {
          const args = s.args.map((a) => evaluate(a, vars));
          if (args.length < 1 || args.length > 2 || args.some((a) => a.t !== "int" && a.t !== "bool")) {
            throw new Stop("error", "range needs whole numbers");
          }
          const [from, to] = args.length === 1 ? [0, num(args[0])] : [num(args[0]), num(args[1])];
          for (let n = from; n < to; n++) {
            tick();
            vars.set(s.name, { t: "int", v: n });
            exec(s.body);
          }
          break;
        }
      }
    }
  }

  try {
    exec(parseProgram(lines));
    return { ok: true, output };
  } catch (error) {
    if (error instanceof Stop) return { ok: false, reason: error.reason, message: error.message };
    return { ok: false, reason: "error", message: String(error) };
  }
}
