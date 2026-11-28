/*
 * Pieces of the Blockly setup that screens need without loading Blockly
 * itself (lib/student/blockly.ts is only imported by the lazy workbench).
 */

/** Shown in the Python where a block still has an empty slot. */
export const EMPTY_SLOT = "?";

export type ProgramLine = { text: string; blockId: string | null };
export type Program = { code: string; lines: ProgramLine[] };
