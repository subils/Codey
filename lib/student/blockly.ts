import * as Blockly from "blockly/core";
import * as En from "blockly/msg/en";
import { Order, PythonGenerator } from "blockly/python";

import type { TopicId } from "@/lib/contracts";

import { EMPTY_SLOT, type Program, type ProgramLine } from "./blockly-shared";

/*
 * Codey's Blockly setup (browser only: loaded by the blocks sheet through
 * next/dynamic with ssr: false).
 *
 * - Blocks are Codey's own, labelled like the Python they produce, so the
 *   block and the line read the same ("total += i", "for i in range(1, 6):").
 * - Variables are fixed by the problem (docs/PLAN.md): blocks pick them from a
 *   dropdown of the problem's names; there is no "create" or "rename".
 * - Colours follow DESIGN.md: variables sky, conditionals plum, loops orange,
 *   numbers blue, output neutral.
 * - The generator matches the bank's style: 4-space indent, no `x = None`
 *   preamble, `total += i`, double-quoted strings. Every line carries the id of
 *   the block that produced it.
 */

Blockly.setLocale(En as unknown as { [key: string]: string });

// ---------------------------------------------------------------- variables

/** Variable names per main workspace id (each sheet has its own workspace). */
const variablesByWorkspace = new Map<string, string[]>();

export function registerWorkspaceVariables(workspaceId: string, names: string[]) {
  variablesByWorkspace.set(workspaceId, names);
}

export function forgetWorkspace(workspaceId: string) {
  variablesByWorkspace.delete(workspaceId);
}

function variableOptions(this: Blockly.FieldDropdown): Blockly.MenuOption[] {
  const ws = this.getSourceBlock()?.workspace;
  const main = ws?.isFlyout ? (ws as Blockly.WorkspaceSvg).targetWorkspace : ws;
  const names = (main && variablesByWorkspace.get(main.id)) ?? [];
  const current = this.getValue();
  const all = current && !names.includes(current) ? [...names, current] : names;
  return (all.length ? all : ["x"]).map((name) => [name, name]);
}

const variableField = () => new Blockly.FieldDropdown(variableOptions);

// ------------------------------------------------------------------- blocks

const STYLE = {
  variables: "codey_variables",
  logic: "codey_logic",
  loops: "codey_loops",
  math: "codey_math",
  output: "codey_output",
} as const;

type BlockInit = (this: Blockly.Block) => void;

function define(type: string, init: BlockInit) {
  Blockly.Blocks[type] = { init };
}

let defined = false;

function defineBlocks() {
  if (defined) return;
  defined = true;

  define("codey_set", function () {
    this.appendValueInput("VALUE").appendField(variableField(), "VAR").appendField("=");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.variables);
    this.setTooltip("Store a value in a variable.");
  });

  define("codey_change", function () {
    this.appendValueInput("DELTA").appendField(variableField(), "VAR").appendField("+=");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.variables);
    this.setTooltip("Add a value to what the variable already holds.");
  });

  define("codey_get", function () {
    this.appendDummyInput().appendField(variableField(), "VAR");
    this.setOutput(true);
    this.setStyle(STYLE.variables);
    this.setTooltip("The value stored in this variable.");
  });

  define("codey_number", function () {
    this.appendDummyInput().appendField(new Blockly.FieldNumber(0), "NUM");
    this.setOutput(true, "Number");
    this.setStyle(STYLE.math);
    this.setTooltip("A number.");
  });

  define("codey_text", function () {
    this.appendDummyInput().appendField("“").appendField(new Blockly.FieldTextInput("text"), "TEXT").appendField("”");
    this.setOutput(true, "String");
    this.setStyle(STYLE.output);
    this.setTooltip("A piece of text.");
  });

  define("codey_arith", function () {
    this.appendValueInput("A");
    this.appendValueInput("B").appendField(
      new Blockly.FieldDropdown([
        ["+", "+"],
        ["-", "-"],
        ["*", "*"],
        ["/", "/"],
        ["//", "//"],
        ["%", "%"],
      ]),
      "OP",
    );
    this.setInputsInline(true);
    this.setOutput(true);
    this.setStyle(STYLE.math);
    this.setTooltip("Operate with two values.");
  });

  define("codey_compare", function () {
    this.appendValueInput("A");
    this.appendValueInput("B").appendField(
      new Blockly.FieldDropdown([
        ["==", "=="],
        ["!=", "!="],
        ["<", "<"],
        ["<=", "<="],
        [">", ">"],
        [">=", ">="],
      ]),
      "OP",
    );
    this.setInputsInline(true);
    this.setOutput(true, "Boolean");
    this.setStyle(STYLE.logic);
    this.setTooltip("Compare two values: True or False.");
  });

  define("codey_if", function () {
    this.appendValueInput("COND").appendField("if");
    this.appendDummyInput().appendField(":");
    this.appendStatementInput("DO");
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.logic);
    this.setTooltip("Run the blocks inside only when the condition is True.");
  });

  define("codey_if_else", function () {
    this.appendValueInput("COND").appendField("if");
    this.appendDummyInput().appendField(":");
    this.appendStatementInput("DO");
    this.appendDummyInput().appendField("else:");
    this.appendStatementInput("ELSE");
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.logic);
    this.setTooltip("Run the first blocks when the condition is True, the second ones when it is False.");
  });

  define("codey_for_range", function () {
    this.appendValueInput("START").appendField("for").appendField(variableField(), "VAR").appendField("in range(");
    this.appendValueInput("STOP").appendField(",");
    this.appendDummyInput().appendField("):");
    this.appendStatementInput("DO");
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.loops);
    this.setTooltip("Repeat the blocks inside once for each number of the range.");
  });

  define("codey_for_range_stop", function () {
    this.appendValueInput("STOP").appendField("for").appendField(variableField(), "VAR").appendField("in range(");
    this.appendDummyInput().appendField("):");
    this.appendStatementInput("DO");
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.loops);
    this.setTooltip("Repeat the blocks inside once for each number of the range.");
  });

  define("codey_while", function () {
    this.appendValueInput("COND").appendField("while");
    this.appendDummyInput().appendField(":");
    this.appendStatementInput("DO");
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.loops);
    this.setTooltip("Repeat the blocks inside while the condition is True.");
  });

  define("codey_print", function () {
    this.appendValueInput("VALUE").appendField("print(");
    this.appendDummyInput().appendField(")");
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.output);
    this.setTooltip("Show a value on the screen.");
  });

  define("codey_print_two", function () {
    this.appendValueInput("A").appendField("print(");
    this.appendValueInput("B").appendField(",");
    this.appendDummyInput().appendField(")");
    this.setInputsInline(true);
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setStyle(STYLE.output);
    this.setTooltip("Show two values on the same line.");
  });
}

// ---------------------------------------------------------------- generator

const MARK_IN = "#@> ";
const MARK_OUT = "#@< ";

const generator = new PythonGenerator("CodeyPython");
generator.INDENT = "    ";
generator.STATEMENT_PREFIX = `${MARK_IN}%1\n`;
generator.STATEMENT_SUFFIX = `${MARK_OUT}%1\n`;

// No `x = None` preamble: the bank never declares variables up front.
const baseInit = generator.init.bind(generator);
generator.init = (workspace: Blockly.Workspace) => {
  baseInit(workspace);
  delete (generator as unknown as { definitions_: Record<string, string> }).definitions_.variables;
};

const ADDITIVE = new Set(["+", "-"]);

function value(block: Blockly.Block, name: string, order: number) {
  return generator.valueToCode(block, name, order) || EMPTY_SLOT;
}

function body(block: Blockly.Block, name: string) {
  return generator.statementToCode(block, name) || `${generator.INDENT}pass\n`;
}

const name = (block: Blockly.Block) => block.getFieldValue("VAR") as string;

const forBlock: Record<string, (block: Blockly.Block) => string | [string, number]> = {
  codey_set: (b) => `${name(b)} = ${value(b, "VALUE", Order.NONE)}\n`,
  codey_change: (b) => `${name(b)} += ${value(b, "DELTA", Order.NONE)}\n`,
  codey_get: (b) => [name(b), Order.ATOMIC],
  codey_number: (b) => [String(b.getFieldValue("NUM")), Order.ATOMIC],
  codey_text: (b) => [JSON.stringify(String(b.getFieldValue("TEXT"))), Order.ATOMIC],
  codey_arith: (b) => {
    const op = b.getFieldValue("OP") as string;
    const order = ADDITIVE.has(op) ? Order.ADDITIVE : Order.MULTIPLICATIVE;
    // Left operand never needs parentheses at the same precedence; the right
    // one keeps them for non-associative operators: a - (b - c).
    const right = op === "+" || op === "*" ? order + 0.1 : order;
    return [`${value(b, "A", order + 0.1)} ${op} ${value(b, "B", right)}`, order];
  },
  codey_compare: (b) => [
    `${value(b, "A", Order.RELATIONAL)} ${b.getFieldValue("OP")} ${value(b, "B", Order.RELATIONAL)}`,
    Order.RELATIONAL,
  ],
  codey_if: (b) => `if ${value(b, "COND", Order.NONE)}:\n${body(b, "DO")}`,
  codey_if_else: (b) => `if ${value(b, "COND", Order.NONE)}:\n${body(b, "DO")}else:\n${body(b, "ELSE")}`,
  codey_for_range: (b) =>
    `for ${name(b)} in range(${value(b, "START", Order.NONE)}, ${value(b, "STOP", Order.NONE)}):\n${body(b, "DO")}`,
  codey_for_range_stop: (b) => `for ${name(b)} in range(${value(b, "STOP", Order.NONE)}):\n${body(b, "DO")}`,
  codey_while: (b) => `while ${value(b, "COND", Order.NONE)}:\n${body(b, "DO")}`,
  codey_print: (b) => `print(${value(b, "VALUE", Order.NONE)})\n`,
  codey_print_two: (b) => `print(${value(b, "A", Order.NONE)}, ${value(b, "B", Order.NONE)})\n`,
};
Object.assign(generator.forBlock, forBlock);


const MARK_RE = /^\s*#@([<>]) '(.*)'$/;

/** Python of the whole workspace, one entry per line with the id of its block. */
export function generateProgram(workspace: Blockly.Workspace): Program {
  const raw = generator.workspaceToCode(workspace);
  const stack: string[] = [];
  const lines: ProgramLine[] = [];
  for (const line of raw.split("\n")) {
    const mark = MARK_RE.exec(line);
    if (mark) {
      if (mark[1] === ">") stack.push(mark[2]);
      else stack.pop();
      continue;
    }
    const text = line.replace(/\s+$/, "");
    if (!text) continue;
    lines.push({ text, blockId: stack.at(-1) ?? null });
  }
  return { code: lines.map((l) => l.text).join("\n"), lines };
}

// -------------------------------------------------------------------- theme

let theme: Blockly.Theme | null = null;

function codeyTheme(): Blockly.Theme {
  if (theme) return theme;
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono").trim();
  const style = (primary: string, secondary: string, tertiary: string) => ({
    colourPrimary: primary,
    colourSecondary: secondary,
    colourTertiary: tertiary,
  });
  theme = Blockly.Theme.defineTheme("codey", {
    name: "codey",
    base: Blockly.Themes.Classic,
    blockStyles: {
      [STYLE.variables]: style("#19A7FF", "#8CD3FF", "#0E86D4"),
      [STYLE.logic]: style("#9A62C8", "#C9A9E6", "#7A47B6"),
      [STYLE.loops]: style("#FF7A00", "#FFB061", "#D86600"),
      [STYLE.math]: style("#0B63F3", "#6FA2F8", "#0A4FC2"),
      [STYLE.output]: style("#6E6A80", "#A9A6B6", "#55526A"),
    },
    categoryStyles: {
      variables: { colour: "#19A7FF" },
      logic: { colour: "#9A62C8" },
      loops: { colour: "#FF7A00" },
      math: { colour: "#0B63F3" },
      output: { colour: "#6E6A80" },
    },
    componentStyles: {
      workspaceBackgroundColour: "#FFFFFF",
      toolboxBackgroundColour: "#FAFAFA",
      toolboxForegroundColour: "#5E5853",
      flyoutBackgroundColour: "#F1ECE9",
      flyoutForegroundColour: "#161616",
      flyoutOpacity: 1,
      scrollbarColour: "#D9D2CD",
      scrollbarOpacity: 1,
      insertionMarkerColour: "#161616",
      insertionMarkerOpacity: 0.18,
      cursorColour: "#161616",
    },
    fontStyle: { family: mono || "ui-monospace, monospace", weight: "500", size: 12.5 },
    startHats: false,
  });
  return theme;
}

// ------------------------------------------------------------------ toolbox

type ToolboxBlock = Blockly.utils.toolbox.BlockInfo;

const number = (n: number) => ({ shadow: { type: "codey_number", fields: { NUM: n } } });

function toolbox(topic: TopicId, variables: string[]): Blockly.utils.toolbox.ToolboxDefinition {
  const vars = variables.length ? variables : ["x"];
  const loopVar = vars.includes("i") ? "i" : vars[vars.length - 1];
  const field = (v: string) => ({ VAR: v });

  const variableBlocks: ToolboxBlock[] = [
    ...vars.map((v) => ({ kind: "block", type: "codey_set", fields: field(v), inputs: { VALUE: number(0) } })),
    ...vars.map((v) => ({ kind: "block", type: "codey_get", fields: field(v) })),
    { kind: "block", type: "codey_change", fields: field(vars[0]), inputs: { DELTA: number(1) } },
  ];
  const arith = (op: string) => ({ kind: "block", type: "codey_arith", fields: { OP: op }, inputs: { A: number(1), B: number(1) } });
  const mathBlocks: ToolboxBlock[] = [
    { kind: "block", type: "codey_number", fields: { NUM: 0 } },
    arith("+"),
    arith("-"),
    arith("*"),
    ...(topic === "variables" ? [] : [arith("%")]),
  ];
  const logicBlocks: ToolboxBlock[] = [
    { kind: "block", type: "codey_if" },
    { kind: "block", type: "codey_if_else" },
    { kind: "block", type: "codey_compare", fields: { OP: "==" } },
    { kind: "block", type: "codey_compare", fields: { OP: ">" } },
  ];
  const loopBlocks: ToolboxBlock[] = [
    { kind: "block", type: "codey_for_range", fields: field(loopVar), inputs: { START: number(0), STOP: number(10) } },
    { kind: "block", type: "codey_for_range_stop", fields: field(loopVar), inputs: { STOP: number(10) } },
    { kind: "block", type: "codey_while" },
  ];
  const outputBlocks: ToolboxBlock[] = [
    { kind: "block", type: "codey_print" },
    { kind: "block", type: "codey_print_two" },
    { kind: "block", type: "codey_text", fields: { TEXT: "text" } },
  ];

  const category = (name: string, style: string, contents: ToolboxBlock[]) => ({
    kind: "category",
    name,
    categorystyle: style,
    // The colour shows as a swatch before the label (styled in blockly.css).
    cssconfig: { icon: `blocklyToolboxCategoryIcon codey-swatch codey-swatch--${style}` },
    contents,
  });

  return {
    kind: "categoryToolbox",
    contents: [
      category("Variables", "variables", variableBlocks),
      ...(topic === "loops" ? [category("Loops", "loops", loopBlocks)] : []),
      ...(topic === "variables" ? [] : [category("Logic", "logic", logicBlocks)]),
      category("Math", "math", mathBlocks),
      category("Output", "output", outputBlocks),
    ],
  };
}

// --------------------------------------------------------------- workspace

export function createWorkspace(host: HTMLElement, topic: TopicId, variables: string[]) {
  defineBlocks();
  const workspace = Blockly.inject(host, {
    toolbox: toolbox(topic, variables),
    theme: codeyTheme(),
    renderer: "zelos",
    // Served from public/ (copied from node_modules/blockly/media): no external fetches.
    media: "/blockly-media/",
    // Drawn controls replace Blockly's sprites (blocks-workbench.tsx); dragging a
    // block back onto the toolbox deletes it.
    trashcan: false,
    sounds: false,
    grid: { spacing: 24, length: 1.5, colour: "#E2DAD4", snap: true },
    move: { scrollbars: true, drag: true, wheel: true },
    zoom: { controls: false, wheel: false, startScale: 0.82, maxScale: 1.4, minScale: 0.5, scaleSpeed: 1.15 },
  });
  registerWorkspaceVariables(workspace.id, variables);
  return workspace;
}

export { Blockly };
