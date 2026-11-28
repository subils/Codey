"use client";

import * as Blockly from "blockly/core";
import { useEffect, useRef } from "react";

import {
  applyBlockStatuses,
  createWorkspaceOptions,
  generateProgram,
  registerCodeyBlocks,
  setProblemVariables,
  watchProgram,
} from "@/lib/blockly";
import type { BlockStatus, TopicId } from "@/lib/contracts";
import type { Program } from "@/lib/student/blockly-shared";

import { Minus, Plus, Recenter } from "./visuals";
import "./blockly.css";

/*
 * Blockly workspace of one blocks sheet, on top of Codey's engine
 * (lib/blockly: blocks, bank-exact generator, closed variables, status
 * classes). Loaded with next/dynamic (ssr: false) from blocks-sheet.tsx, so
 * Blockly never reaches the server or the other screens. This file only adds
 * the screen: saving on this laptop, the drawn controls and the status marks.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const LABEL: Partial<Record<BlockStatus, string>> = { incorrect: "Not right yet", unnecessary: "Not needed" };

function readSaved(key: string): object | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as object) : null;
  } catch {
    return null;
  }
}

function save(key: string, workspace: Blockly.WorkspaceSvg) {
  try {
    window.localStorage.setItem(key, JSON.stringify(Blockly.serialization.workspaces.save(workspace)));
  } catch {
    // Private mode or full storage: the blocks stay on screen, just not saved.
  }
}

function clearMarks(workspace: Blockly.WorkspaceSvg) {
  for (const block of workspace.getAllBlocks(false)) {
    const root = (block as Blockly.BlockSvg).getSvgRoot();
    root.querySelector(":scope > .codey-mark")?.remove();
    root.querySelector(":scope > .codey-halo")?.remove();
  }
}

/**
 * Incorrect blocks get a tomato ring outside a white gap, drawn as a copy of
 * the block's outline behind it, so the mark stays visible on any block colour.
 */
function addHalo(block: Blockly.BlockSvg) {
  const outline = (block as unknown as { pathObject: { svgPath: SVGPathElement } }).pathObject.svgPath;
  const halo = document.createElementNS(SVG_NS, "path");
  halo.setAttribute("class", "codey-halo");
  halo.setAttribute("d", outline.getAttribute("d") ?? "");
  block.getSvgRoot().insertBefore(halo, outline);
}

/**
 * Right edge of the block's first row, in block units. A block with a body
 * (for, while, if) is as wide as its widest child; its mark belongs next to
 * the header, so measure the fields and value blocks before the first body.
 */
function headerWidth(block: Blockly.BlockSvg): number {
  const statement = Blockly.inputs.inputTypes.STATEMENT;
  if (!block.inputList.some((input) => input.type === statement)) return block.width;
  const left = block.getSvgRoot().getBoundingClientRect().left;
  const scale = block.workspace.scale || 1;
  let right = 0;
  for (const input of block.inputList) {
    if (input.type === statement) break;
    for (const field of input.fieldRow) {
      const root = field.getSvgRoot();
      if (root) right = Math.max(right, root.getBoundingClientRect().right);
    }
    const child = input.connection?.targetBlock() as Blockly.BlockSvg | null | undefined;
    if (child) right = Math.max(right, child.getSvgRoot().getBoundingClientRect().right);
  }
  return right > left ? (right - left) / scale + 8 : block.width;
}

/** A badge drawn inside the block's own SVG group, so it moves with the block. */
function addMark(block: Blockly.BlockSvg, status: BlockStatus) {
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("class", `codey-mark codey-mark--${status}`);
  const rowHeight = Math.min(block.height, 48);
  const x = headerWidth(block) + 10;
  const label = LABEL[status];
  if (label) {
    const width = label.length * 6.6 + 20;
    group.setAttribute("transform", `translate(${x} ${rowHeight / 2 - 12})`);
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("width", String(width));
    rect.setAttribute("height", "24");
    rect.setAttribute("rx", "12");
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", String(width / 2));
    text.setAttribute("y", "16");
    text.setAttribute("text-anchor", "middle");
    text.textContent = label;
    group.append(rect, text);
  } else {
    group.setAttribute("transform", `translate(${x} ${rowHeight / 2 - 10})`);
    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", "10");
    circle.setAttribute("cy", "10");
    circle.setAttribute("r", "10");
    const tick = document.createElementNS(SVG_NS, "path");
    tick.setAttribute("d", "M5.8 10.4l2.8 2.7 5.6-6");
    group.append(circle, tick);
  }
  block.getSvgRoot().append(group);
}

export default function BlocksWorkbench({
  storageKey,
  topic,
  variables,
  statuses,
  onProgram,
}: {
  storageKey: string;
  topic: TopicId;
  variables: string[];
  statuses: Map<string, BlockStatus> | null;
  onProgram: (program: Program, addedBlockId: string | null, reason: "load" | "change") => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const report = useRef(onProgram);
  useEffect(() => {
    report.current = onProgram;
  }, [onProgram]);

  const variablesKey = variables.join("|");

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const names = variablesKey ? variablesKey.split("|") : [];

    registerCodeyBlocks();
    setProblemVariables(names);
    const workspace = Blockly.inject(el, {
      ...createWorkspaceOptions(topic, names),
      // Drawn controls below replace Blockly's sprites; dragging a block back
      // onto the palette deletes it. Media served from public/, never fetched.
      trashcan: false,
      zoom: { controls: false, wheel: false, startScale: 0.78, maxScale: 1.6, minScale: 0.5 },
      media: "/blockly-media/",
    });
    setProblemVariables(names, workspace);
    workspaceRef.current = workspace;

    const saved = readSaved(storageKey);
    if (saved) {
      try {
        Blockly.serialization.workspaces.load(saved, workspace);
      } catch {
        workspace.clear();
      }
    }
    report.current(generateProgram(workspace), null, "load");

    const stop = watchProgram(workspace, ({ lines, code, addedBlockId }) => {
      save(storageKey, workspace);
      report.current({ lines, code }, addedBlockId, "change");
    });

    const resize = new ResizeObserver(() => Blockly.svgResize(workspace));
    resize.observe(el);

    return () => {
      resize.disconnect();
      stop();
      workspace.dispose();
      workspaceRef.current = null;
    };
  }, [storageKey, topic, variablesKey]);

  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace) return;
    clearMarks(workspace);
    const list = statuses ? [...statuses].map(([blockId, status]) => ({ blockId, status })) : [];
    applyBlockStatuses(workspace, list);
    for (const { blockId, status } of list) {
      const block = workspace.getBlockById(blockId) as Blockly.BlockSvg | null;
      if (!block) continue;
      if (status === "incorrect") addHalo(block);
      addMark(block, status);
    }
  }, [statuses]);

  const zoom = (step: number) => workspaceRef.current?.zoomCenter(step);
  const control =
    "flex size-9 items-center justify-center text-ink-soft transition-colors duration-200 hover:bg-canvas-app hover:text-ink";

  return (
    <>
      <div ref={host} className="absolute inset-0" aria-label="Blocks workspace" />
      <div className="absolute right-4 bottom-4 z-10 flex flex-col overflow-hidden rounded-[12px] border border-line bg-surface shadow-soft">
        <button type="button" aria-label="Zoom in" onClick={() => zoom(1)} className={control}>
          <Plus className="size-4" />
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(-1)} className={`${control} border-t border-line`}>
          <Minus className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Show all blocks"
          onClick={() => workspaceRef.current?.zoomToFit()}
          className={`${control} border-t border-line`}
        >
          <Recenter className="size-4" />
        </button>
      </div>
      <p className="pointer-events-none absolute right-[72px] bottom-4 z-10 text-[12px] text-ink-faint">
        To delete a block, drag it back to the palette.
      </p>
    </>
  );
}
