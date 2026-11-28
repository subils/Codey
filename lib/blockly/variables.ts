import type * as Blockly from "blockly/core";

/*
 * Variable names are fixed by the problem (docs/PLAN.md): the palette offers
 * only those names, in a closed dropdown, so every student generates the same
 * names and the exact-match shortcut, the cache and the heatmap work.
 * Registered per workspace; flyout blocks read their target workspace.
 */

const byWorkspace = new WeakMap<Blockly.Workspace, string[]>();
let lastRegistered: string[] = [];

/**
 * Registers the problem's variables. Call it BEFORE `Blockly.inject` (the
 * palette renders on inject) and again with the workspace once it exists.
 * When the problem changes in the same workspace, call it and then
 * `workspace.updateToolbox(...)` so the palette re-renders.
 */
export function setProblemVariables(names: readonly string[], workspace?: Blockly.Workspace): void {
  const clean = [...new Set(names.filter((n) => /^[A-Za-z_]\w*$/.test(n)))];
  if (workspace) byWorkspace.set(workspace, clean);
  lastRegistered = clean;
}

function rootOf(workspace: Blockly.Workspace | null | undefined): Blockly.Workspace | null {
  if (!workspace) return null;
  // Flyout (palette) blocks live in their own workspace.
  const target = (workspace as Blockly.Workspace & { targetWorkspace?: Blockly.Workspace }).targetWorkspace;
  return target ?? workspace;
}

export function getProblemVariables(workspace: Blockly.Workspace | null | undefined): string[] {
  const root = rootOf(workspace);
  return (root && byWorkspace.get(root)) ?? lastRegistered;
}

/** Options for a variable dropdown; never empty (Blockly requires one option). */
export function variableOptions(workspace: Blockly.Workspace | null | undefined): [string, string][] {
  const names = getProblemVariables(workspace);
  return (names.length ? names : ["x"]).map((n) => [n, n]);
}
