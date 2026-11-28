import * as Blockly from "blockly/core";

import type { TopicId } from "@/lib/bank/schema";

import { BLOCK_TYPES } from "./blocks";

/*
 * One flat palette per topic (no categories: few blocks, all visible).
 * Topics build on each other: conditionals add if/else and comparisons,
 * loops add for/while. Number slots come with an editable 0 so blocks are
 * usable as soon as they land.
 */

type ToolboxItem = Blockly.utils.toolbox.BlockInfo;

const num = (value = 0) => ({ shadow: { type: BLOCK_TYPES.number, fields: { NUM: value } } });

const ITEMS = {
  assign: { kind: "block", type: BLOCK_TYPES.assign, inputs: { VALUE: num() } },
  print: { kind: "block", type: BLOCK_TYPES.print },
  print2: { kind: "block", type: BLOCK_TYPES.print2 },
  ifElse: { kind: "block", type: BLOCK_TYPES.ifElse },
  if: { kind: "block", type: BLOCK_TYPES.if },
  forRange: { kind: "block", type: BLOCK_TYPES.forRange, inputs: { FROM: num(0), TO: num(10) } },
  while: { kind: "block", type: BLOCK_TYPES.while },
  variable: { kind: "block", type: BLOCK_TYPES.variable },
  number: { kind: "block", type: BLOCK_TYPES.number, fields: { NUM: 0 } },
  text: { kind: "block", type: BLOCK_TYPES.text, fields: { TEXT: "text" } },
  arithmetic: { kind: "block", type: BLOCK_TYPES.arithmetic, fields: { OP: "+" } },
  compare: { kind: "block", type: BLOCK_TYPES.compare, fields: { OP: "==" }, inputs: { B: num() } },
} satisfies Record<string, ToolboxItem>;

const PALETTES: Record<TopicId, ToolboxItem[]> = {
  variables: [ITEMS.assign, ITEMS.print, ITEMS.print2, ITEMS.variable, ITEMS.number, ITEMS.text, ITEMS.arithmetic],
  conditionals: [ITEMS.assign, ITEMS.ifElse, ITEMS.if, ITEMS.print, ITEMS.variable, ITEMS.number, ITEMS.text, ITEMS.arithmetic, ITEMS.compare],
  loops: [ITEMS.assign, ITEMS.forRange, ITEMS.while, ITEMS.print, ITEMS.variable, ITEMS.number, ITEMS.arithmetic, ITEMS.compare],
};

/**
 * Palette for a topic. Pass the problem's variables so the `for` block
 * starts on the usual loop variable (`i`) instead of the first one.
 */
export function buildToolbox(topic: TopicId, variables: readonly string[] = []): Blockly.utils.toolbox.ToolboxDefinition {
  const loopVar = ["i", "j", "k"].find((v) => variables.includes(v));
  const contents = PALETTES[topic].map((item) =>
    item.type === BLOCK_TYPES.forRange && loopVar ? { ...item, fields: { VAR: loopVar } } : item,
  );
  return { kind: "flyoutToolbox", contents };
}

let theme: Blockly.Theme | null = null;

/** Light theme on the app canvas, Figtree labels (DESIGN.md). */
export function codeyTheme(): Blockly.Theme {
  theme ??= Blockly.Theme.defineTheme("codey", {
    name: "codey",
    base: Blockly.Themes.Classic,
    fontStyle: { family: "var(--font-figtree), system-ui, sans-serif", weight: "600", size: 12 },
    componentStyles: {
      workspaceBackgroundColour: "#fafafa",
      toolboxBackgroundColour: "#ffffff",
      flyoutBackgroundColour: "#ffffff",
      flyoutOpacity: 1,
      scrollbarColour: "#e7e1dd",
      scrollbarOpacity: 0.9,
      insertionMarkerColour: "#16161d",
      insertionMarkerOpacity: 0.2,
      cursorColour: "#16161d",
    },
  });
  return theme;
}

/** Recommended `Blockly.inject` options for a problem of the given topic. */
export function createWorkspaceOptions(topic: TopicId, variables: readonly string[] = []): Blockly.BlocklyOptions {
  return {
    toolbox: buildToolbox(topic, variables),
    theme: codeyTheme(),
    renderer: "zelos",
    trashcan: true,
    sounds: false,
    move: { scrollbars: true, drag: true, wheel: true },
    zoom: { controls: true, wheel: false, startScale: 0.9, maxScale: 1.6, minScale: 0.5 },
    grid: { spacing: 24, length: 2, colour: "#e7e1dd", snap: false },
  };
}
