/*
 * Codey's Blockly engine (no UI). Typical use in a client component:
 *
 *   registerCodeyBlocks();
 *   setProblemVariables(problem.variables);                 // before inject
 *   const ws = Blockly.inject(div, createWorkspaceOptions(topic.id, problem.variables));
 *   setProblemVariables(problem.variables, ws);
 *   const stop = watchProgram(ws, ({ lines, code, addedBlockId }) => {
 *     // debounce ~1.2 s, then POST /api/evaluations { problemId, kind: "blocks", code, lines, addedBlockId }
 *   });
 *   applyBlockStatuses(ws, evaluation.blocks);              // after each response
 *
 * Load Blockly only on the exercise screen: dynamic(() => import(...), { ssr: false }).
 */
export { BLOCK_COLOURS, BLOCK_TYPES, EMPTY_SLOT, registerCodeyBlocks } from "./blocks";
export { generateProgram, INDENT, type GeneratedProgram } from "./generate";
export { applyBlockStatuses, STATUS_CLASS, watchProgram, type ProgramSnapshot } from "./status";
export { buildToolbox, codeyTheme, createWorkspaceOptions } from "./toolbox";
export { getProblemVariables, setProblemVariables } from "./variables";
export { isValidExpression, MAX_STRING_LITERAL, validateProgramLines, type ValidationResult } from "./validate";
