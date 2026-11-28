import type * as Blockly from "blockly/core";
import { Order } from "blockly/python";

import type { StudentLine } from "@/lib/ai/blocks-evaluation";

import { BLOCK_TYPES, codeyGenerator, STATEMENT_TYPES, valueOf } from "./blocks";

/*
 * Turns the workspace into the program the API evaluates: one entry per
 * Python line with the id of the block that produced it (StudentLine[]).
 *
 * Style matches the bank exactly (4-space indentation, `a = a + b`, double
 * quotes, `range(a, b)` with both bounds), so a correct program is an exact
 * match and skips the AI. Rules:
 * - every statement block produces one header line with its own id;
 *   `else:` carries the id of its if block;
 * - an empty body produces `pass` with blockId null (generator output, ignored
 *   by the evaluation);
 * - disabled blocks and loose value blocks produce nothing;
 * - separate stacks are read top to bottom, left to right.
 */

export const INDENT = "    ";

export type GeneratedProgram = {
  lines: StudentLine[];
  /** lines joined with "\n": the `code` field of POST /api/evaluations. */
  code: string;
};

export function generateProgram(workspace: Blockly.Workspace): GeneratedProgram {
  codeyGenerator.init(workspace);
  const lines: StudentLine[] = [];

  const emit = (depth: number, text: string, blockId: string | null) =>
    lines.push({ text: INDENT.repeat(depth) + text, blockId });

  const body = (block: Blockly.Block, input: string, depth: number) => {
    const first = block.getInputTargetBlock(input);
    const before = lines.length;
    walk(first, depth);
    if (lines.length === before) emit(depth, "pass", null);
  };

  function walk(start: Blockly.Block | null, depth: number) {
    for (let block = start; block; block = block.getNextBlock()) {
      if (!block.isEnabled() || !STATEMENT_TYPES.has(block.type)) continue;
      const id = block.id;
      switch (block.type) {
        case BLOCK_TYPES.assign:
          emit(depth, `${block.getFieldValue("VAR")} = ${valueOf(block, "VALUE", Order.NONE)}`, id);
          break;
        case BLOCK_TYPES.print:
          emit(depth, `print(${valueOf(block, "VALUE", Order.NONE)})`, id);
          break;
        case BLOCK_TYPES.print2:
          emit(depth, `print(${valueOf(block, "A", Order.NONE)}, ${valueOf(block, "B", Order.NONE)})`, id);
          break;
        case BLOCK_TYPES.if:
          emit(depth, `if ${valueOf(block, "COND", Order.NONE)}:`, id);
          body(block, "DO", depth + 1);
          break;
        case BLOCK_TYPES.ifElse:
          emit(depth, `if ${valueOf(block, "COND", Order.NONE)}:`, id);
          body(block, "DO", depth + 1);
          emit(depth, "else:", id);
          body(block, "ELSE", depth + 1);
          break;
        case BLOCK_TYPES.forRange:
          emit(
            depth,
            `for ${block.getFieldValue("VAR")} in range(${valueOf(block, "FROM", Order.NONE)}, ${valueOf(block, "TO", Order.NONE)}):`,
            id,
          );
          body(block, "DO", depth + 1);
          break;
        case BLOCK_TYPES.while:
          emit(depth, `while ${valueOf(block, "COND", Order.NONE)}:`, id);
          body(block, "DO", depth + 1);
          break;
      }
    }
  }

  for (const top of workspace.getTopBlocks(true)) {
    if (STATEMENT_TYPES.has(top.type)) walk(top, 0);
  }

  return { lines, code: lines.map((l) => l.text).join("\n") };
}
