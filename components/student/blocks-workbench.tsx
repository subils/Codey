"use client";

import { useEffect, useRef } from "react";

import type { BlockStatus, TopicId } from "@/lib/contracts";
import { Blockly, createWorkspace, forgetWorkspace, generateProgram } from "@/lib/student/blockly";
import type { Program } from "@/lib/student/blockly-shared";

import { Minus, Plus, Recenter } from "./visuals";
import "./blockly.css";

/*
 * Blockly workspace of one blocks sheet. Loaded with next/dynamic (ssr:
 * false) from blocks-sheet.tsx, so Blockly never reaches the server or the
 * other screens. Blocks are saved on this laptop (localStorage) per student
 * and problem, and every real change reports the regenerated program.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const STATUS_CLASSES = ["codey-ok", "codey-incorrect", "codey-unnecessary"] as const;
const LABEL: Partial<Record<BlockStatus, string>> = { incorrect: "Not right yet", unnecessary: "Not needed" };

/** Events that change the program (not selection, scrolling or typing mid-edit). */
const PROGRAM_EVENTS = new Set<string>([
  Blockly.Events.BLOCK_CREATE,
  Blockly.Events.BLOCK_DELETE,
  Blockly.Events.BLOCK_CHANGE,
  Blockly.Events.BLOCK_MOVE,
]);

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
    const svg = block as Blockly.BlockSvg;
    STATUS_CLASSES.forEach((c) => svg.removeClass(c));
    svg.getSvgRoot().querySelector(":scope > .codey-mark")?.remove();
    svg.getSvgRoot().querySelector(":scope > .codey-halo")?.remove();
  }
}

/**
 * Incorrect blocks get a tomato ring outside a white gap, drawn as a copy of
 * the block's outline behind it, so the mark stays visible on any topic colour.
 */
function addHalo(block: Blockly.BlockSvg) {
  const outline = (block as unknown as { pathObject: { svgPath: SVGPathElement } }).pathObject.svgPath;
  const halo = document.createElementNS(SVG_NS, "path");
  halo.setAttribute("class", "codey-halo");
  halo.setAttribute("d", outline.getAttribute("d") ?? "");
  block.getSvgRoot().insertBefore(halo, outline);
}

/** A badge drawn inside the block's own SVG group, so it moves with the block. */
function addMark(block: Blockly.BlockSvg, status: BlockStatus) {
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("class", `codey-mark codey-mark--${status}`);
  const rowHeight = Math.min(block.height, 48);
  const x = block.width + 10;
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
    const workspace = createWorkspace(el, topic, variablesKey ? variablesKey.split("|") : []);
    workspaceRef.current = workspace;

    let loading = true;
    const saved = readSaved(storageKey);
    if (saved) {
      try {
        Blockly.serialization.workspaces.load(saved, workspace);
      } catch {
        workspace.clear();
      }
    }
    loading = false;
    const first = generateProgram(workspace);
    let lastCode = first.code;
    report.current(first, null, "load");

    const listener = (event: Blockly.Events.Abstract) => {
      if (loading || event.isUiEvent || !PROGRAM_EVENTS.has(event.type)) return;
      save(storageKey, workspace);
      // Moving blocks around the canvas without connecting them changes no code.
      const program = generateProgram(workspace);
      if (program.code === lastCode) return;
      lastCode = program.code;
      const blockId = "blockId" in event ? ((event as { blockId?: string }).blockId ?? null) : null;
      const added = event.type === Blockly.Events.BLOCK_DELETE ? null : blockId;
      report.current(program, added, "change");
    };
    workspace.addChangeListener(listener);

    const resize = new ResizeObserver(() => Blockly.svgResize(workspace));
    resize.observe(el);

    return () => {
      resize.disconnect();
      workspace.removeChangeListener(listener);
      forgetWorkspace(workspace.id);
      workspace.dispose();
      workspaceRef.current = null;
    };
  }, [storageKey, topic, variablesKey]);

  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace) return;
    clearMarks(workspace);
    if (!statuses) return;
    for (const [id, status] of statuses) {
      const block = workspace.getBlockById(id) as Blockly.BlockSvg | null;
      if (!block) continue;
      block.addClass(`codey-${status}`);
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
      <p className="pointer-events-none absolute bottom-4 left-[148px] z-10 text-[12px] text-ink-faint">
        To delete a block, drag it back to the left.
      </p>
    </>
  );
}
