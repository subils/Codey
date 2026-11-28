import * as Blockly from "blockly/core";

import type { BlockStatus } from "@/lib/contracts";

import { STATEMENT_TYPES } from "./blocks";
import { generateProgram, type GeneratedProgram } from "./generate";

/*
 * Glue between the workspace and the evaluation:
 * - watchProgram: recomputes the program on every real edit and reports the
 *   statement block that was just added or edited (`addedBlockId` of
 *   POST /api/evaluations, used for the wrong-block streak). Debouncing
 *   (~1.2 s, docs/PLAN.md) belongs to the screen.
 * - applyBlockStatuses: tags block SVGs with CSS classes so the screen can
 *   style them (classes below; the screen defines the look).
 */

export const STATUS_CLASS: Record<BlockStatus, string> = {
  ok: "codey-block--ok",
  incorrect: "codey-block--incorrect",
  unnecessary: "codey-block--unnecessary",
};

const ALL_STATUS_CLASSES = Object.values(STATUS_CLASS);

export type ProgramSnapshot = GeneratedProgram & {
  /** Statement block just added or edited, or null (deletes, reorders). */
  addedBlockId: string | null;
};

function statementAncestorId(workspace: Blockly.Workspace, blockId: string | undefined): string | null {
  let block = blockId ? workspace.getBlockById(blockId) : null;
  while (block && !STATEMENT_TYPES.has(block.type)) block = block.getParent();
  return block?.id ?? null;
}

const EDIT_EVENTS = new Set<string>([
  Blockly.Events.BLOCK_CREATE,
  Blockly.Events.BLOCK_DELETE,
  Blockly.Events.BLOCK_CHANGE,
  Blockly.Events.BLOCK_MOVE,
]);

/** Calls `onChange` when the generated program changes. Returns an unsubscribe. */
export function watchProgram(
  workspace: Blockly.Workspace,
  onChange: (snapshot: ProgramSnapshot) => void,
): () => void {
  let lastCode: string | null = null;

  const listener = (event: Blockly.Events.Abstract) => {
    if (event.isUiEvent || !EDIT_EVENTS.has(event.type)) return;
    const program = generateProgram(workspace);
    if (program.code === lastCode) return;
    lastCode = program.code;
    const blockId = (event as Blockly.Events.BlockBase).blockId;
    const addedBlockId = event.type === Blockly.Events.BLOCK_DELETE ? null : statementAncestorId(workspace, blockId);
    onChange({ ...program, addedBlockId });
  };

  workspace.addChangeListener(listener);
  return () => workspace.removeChangeListener(listener);
}

/** Tags every block with its evaluation status (or clears them all with []). */
export function applyBlockStatuses(
  workspace: Blockly.WorkspaceSvg,
  statuses: readonly { blockId: string; status: BlockStatus }[],
): void {
  for (const block of workspace.getAllBlocks(false)) {
    (block as Blockly.BlockSvg).getSvgRoot()?.classList.remove(...ALL_STATUS_CLASSES);
  }
  for (const { blockId, status } of statuses) {
    const block = workspace.getBlockById(blockId) as Blockly.BlockSvg | null;
    block?.getSvgRoot()?.classList.add(STATUS_CLASS[status]);
  }
}
