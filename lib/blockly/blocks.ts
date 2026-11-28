import * as Blockly from "blockly/core";
import * as En from "blockly/msg/en";
import { Order, PythonGenerator } from "blockly/python";

import { variableOptions } from "./variables";

/*
 * Codey blocks: a small, Python-shaped vocabulary that covers exactly what the
 * bank uses (assignment, print, if/else, for … in range(a, b), while, numbers,
 * strings, variables, arithmetic and comparisons). Labels are English and read
 * like the Python they generate, so blocks are a bridge to real code.
 *
 * Statement blocks are generated line by line in ./generate.ts (each line
 * keeps its block id); this file only defines the blocks and the expression
 * generator.
 */

export const BLOCK_COLOURS = {
  variables: "#19A7FF", // set / variable (topic Variables, DESIGN.md)
  values: "#FF6FB5", // numbers, text, arithmetic
  logic: "#9A62C8", // if / else / comparisons (topic Conditionals)
  loops: "#FF7A00", // for / while (topic Loops)
  output: "#5E5853", // print
} as const;

export const BLOCK_TYPES = {
  assign: "codey_assign",
  variable: "codey_variable",
  number: "codey_number",
  text: "codey_text",
  arithmetic: "codey_arithmetic",
  compare: "codey_compare",
  print: "codey_print",
  print2: "codey_print2",
  if: "codey_if",
  ifElse: "codey_if_else",
  forRange: "codey_for_range",
  while: "codey_while",
} as const;

export const ARITHMETIC_OPERATORS = ["+", "-", "*", "/", "//", "%"] as const;
export const COMPARE_OPERATORS = ["==", "!=", "<", "<=", ">", ">="] as const;

const opOptions = (ops: readonly string[]): [string, string][] => ops.map((o) => [o, o]);

function variableField(this: Blockly.FieldDropdown): [string, string][] {
  return variableOptions(this.getSourceBlock()?.workspace);
}

type BlockDef = { init(this: Blockly.Block): void };

const definitions: Record<string, BlockDef> = {
  [BLOCK_TYPES.assign]: {
    init() {
      this.appendValueInput("VALUE")
        .appendField("set")
        .appendField(new Blockly.FieldDropdown(variableField), "VAR")
        .appendField("to");
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(BLOCK_COLOURS.variables);
      this.setTooltip("Store a value in a variable: name = value");
    },
  },
  [BLOCK_TYPES.variable]: {
    init() {
      this.appendDummyInput().appendField(new Blockly.FieldDropdown(variableField), "VAR");
      this.setOutput(true);
      this.setColour(BLOCK_COLOURS.variables);
      this.setTooltip("The current value of a variable");
    },
  },
  [BLOCK_TYPES.number]: {
    init() {
      this.appendDummyInput().appendField(new Blockly.FieldNumber(0, undefined, undefined, 1), "NUM");
      this.setOutput(true);
      this.setColour(BLOCK_COLOURS.values);
      this.setTooltip("A whole number");
    },
  },
  [BLOCK_TYPES.text]: {
    init() {
      this.appendDummyInput()
        .appendField("“")
        // Same limit as the server grammar (lib/blockly/validate.ts).
        .appendField(new Blockly.FieldTextInput("text", (value: string) => value.slice(0, 40)), "TEXT")
        .appendField("”");
      this.setOutput(true);
      this.setColour(BLOCK_COLOURS.values);
      this.setTooltip("A piece of text");
    },
  },
  [BLOCK_TYPES.arithmetic]: {
    init() {
      this.appendValueInput("A");
      this.appendValueInput("B").appendField(new Blockly.FieldDropdown(opOptions(ARITHMETIC_OPERATORS)), "OP");
      this.setInputsInline(true);
      this.setOutput(true);
      this.setColour(BLOCK_COLOURS.values);
      this.setTooltip("Arithmetic: + - * / // (whole division) % (remainder)");
    },
  },
  [BLOCK_TYPES.compare]: {
    init() {
      this.appendValueInput("A");
      this.appendValueInput("B").appendField(new Blockly.FieldDropdown(opOptions(COMPARE_OPERATORS)), "OP");
      this.setInputsInline(true);
      this.setOutput(true, "Boolean");
      this.setColour(BLOCK_COLOURS.logic);
      this.setTooltip("Compare two values: true or false");
    },
  },
  [BLOCK_TYPES.print]: {
    init() {
      this.appendValueInput("VALUE").appendField("print");
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(BLOCK_COLOURS.output);
      this.setTooltip("Show a value");
    },
  },
  [BLOCK_TYPES.print2]: {
    init() {
      this.appendValueInput("A").appendField("print");
      this.appendValueInput("B").appendField(",");
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(BLOCK_COLOURS.output);
      this.setTooltip("Show two values on one line");
    },
  },
  [BLOCK_TYPES.if]: {
    init() {
      this.appendValueInput("COND").setCheck("Boolean").appendField("if");
      this.appendStatementInput("DO");
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(BLOCK_COLOURS.logic);
      this.setTooltip("Run the inner blocks only when the condition is true");
    },
  },
  [BLOCK_TYPES.ifElse]: {
    init() {
      this.appendValueInput("COND").setCheck("Boolean").appendField("if");
      this.appendStatementInput("DO");
      this.appendDummyInput().appendField("else");
      this.appendStatementInput("ELSE");
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(BLOCK_COLOURS.logic);
      this.setTooltip("Run one group of blocks or the other");
    },
  },
  [BLOCK_TYPES.forRange]: {
    init() {
      this.appendValueInput("FROM")
        .appendField("for")
        .appendField(new Blockly.FieldDropdown(variableField), "VAR")
        .appendField("in range(");
      this.appendValueInput("TO").appendField(",");
      this.appendDummyInput().appendField(")");
      this.appendStatementInput("DO");
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(BLOCK_COLOURS.loops);
      this.setTooltip("Repeat the inner blocks for each number from the first value up to, but not including, the second");
    },
  },
  [BLOCK_TYPES.while]: {
    init() {
      this.appendValueInput("COND").setCheck("Boolean").appendField("while");
      this.appendStatementInput("DO");
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(BLOCK_COLOURS.loops);
      this.setTooltip("Repeat the inner blocks while the condition is true");
    },
  },
};

/** Python generator for the expression blocks (statements: ./generate.ts). */
export const codeyGenerator = new PythonGenerator("Codey");

const ARITHMETIC_ORDER: Record<string, Order> = {
  "+": Order.ADDITIVE,
  "-": Order.ADDITIVE,
  "*": Order.MULTIPLICATIVE,
  "/": Order.MULTIPLICATIVE,
  "//": Order.MULTIPLICATIVE,
  "%": Order.MULTIPLICATIVE,
};

/** Placeholder for an empty slot, visible in the live Python. */
export const EMPTY_SLOT = "___";

export function valueOf(block: Blockly.Block, input: string, order: Order): string {
  return codeyGenerator.valueToCode(block, input, order) || EMPTY_SLOT;
}

codeyGenerator.forBlock[BLOCK_TYPES.variable] = (block) => [block.getFieldValue("VAR"), Order.ATOMIC];
codeyGenerator.forBlock[BLOCK_TYPES.number] = (block) => [String(Number(block.getFieldValue("NUM"))), Order.ATOMIC];
codeyGenerator.forBlock[BLOCK_TYPES.text] = (block) => [JSON.stringify(String(block.getFieldValue("TEXT"))), Order.ATOMIC];
codeyGenerator.forBlock[BLOCK_TYPES.arithmetic] = (block) => {
  const op = block.getFieldValue("OP") as string;
  const order = ARITHMETIC_ORDER[op] ?? Order.ADDITIVE;
  return [`${valueOf(block, "A", order)} ${op} ${valueOf(block, "B", order)}`, order];
};
codeyGenerator.forBlock[BLOCK_TYPES.compare] = (block) => {
  const op = block.getFieldValue("OP") as string;
  return [`${valueOf(block, "A", Order.RELATIONAL)} ${op} ${valueOf(block, "B", Order.RELATIONAL)}`, Order.RELATIONAL];
};

let registered = false;

/** Registers the Codey blocks once (safe to call many times). */
export function registerCodeyBlocks(): void {
  if (registered) return;
  // blockly/core ships without UI strings (context menus, trashcan, labels).
  Blockly.setLocale(En as unknown as { [key: string]: string });
  for (const [type, def] of Object.entries(definitions)) Blockly.Blocks[type] = def;
  registered = true;
}

export const STATEMENT_TYPES: ReadonlySet<string> = new Set([
  BLOCK_TYPES.assign,
  BLOCK_TYPES.print,
  BLOCK_TYPES.print2,
  BLOCK_TYPES.if,
  BLOCK_TYPES.ifElse,
  BLOCK_TYPES.forRange,
  BLOCK_TYPES.while,
]);
