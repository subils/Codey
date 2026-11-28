import type { GeneratedProgram } from "@/lib/blockly/generate";

/*
 * What the student screens need from the Blockly engine (lib/blockly)
 * without loading Blockly: only the lazy workbench imports the engine.
 */

/** Same value as EMPTY_SLOT in lib/blockly/blocks.ts: an empty slot in the Python. */
export const EMPTY_SLOT = "___";

export type ProgramLine = GeneratedProgram["lines"][number];
export type Program = GeneratedProgram;
