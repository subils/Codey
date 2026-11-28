/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import Link from "next/link";
import { useId, useState } from "react";

import type { ClassStudent, HeatmapProblem, HeatStatus, StudentProblemProgress, StudentState } from "@/lib/contracts";
import { classLineHeat, heatMix, studentLineHeat, type HeatTone } from "@/lib/teacher/aggregate";

import { StatusCharacter } from "./status-character";

/**
 * The heatmap of one problem (DESIGN.md "Mapa de calor"): each line in
 * JetBrains Mono over a tint of tomato (wrong) or green (right) whose
 * strength is the share of students, with the number always written next to
 * it, never colour alone.
 *   - class mode: share of the class per line, and who struggles (click a
 *     line to list them);
 *   - student mode: one student's latest status per line.
 */

const MAX_FACES = 4;

export function heatBackground(tone: HeatTone, share: number): string | undefined {
  if (tone === "none") return undefined;
  const color = tone === "wrong" ? "var(--color-heat-wrong)" : "var(--color-heat-right)";
  return `color-mix(in oklab, ${color} ${heatMix(share)}%, var(--color-surface))`;
}

const pct = (share: number) => `${Math.round(share * 100)}%`;

type ClassModeProps = {
  mode: "class";
  problem: HeatmapProblem;
  /** The class, to draw each struggling student with their state. */
  students: readonly ClassStudent[];
  /** Smaller rows without faces or the student list (problem cards). */
  compact?: boolean;
};

type StudentModeProps = {
  mode: "student";
  problem: HeatmapProblem;
  progress: StudentProblemProgress;
};

export type HeatmapLinesProps = ClassModeProps | StudentModeProps;

export function HeatmapLines(props: HeatmapLinesProps) {
  return props.mode === "class" ? <ClassLines {...props} /> : <StudentLines {...props} />;
}

function LineNumber({ index }: { index: number }) {
  return (
    <span aria-hidden="true" className="w-6 shrink-0 text-right font-mono text-[12px] leading-[2.1] text-ink-faint tabular-nums">
      {index + 1}
    </span>
  );
}

function Code({ text, background, compact }: { text: string; background?: string; compact?: boolean }) {
  return (
    <code
      className={`block min-w-0 flex-1 overflow-x-auto rounded-[8px] px-3 font-mono whitespace-pre text-ink ${
        compact ? "py-[3px] text-[12.5px]" : "py-[5px] text-[13.5px]"
      } ${background ? "" : "bg-surface-sunk/60"}`}
      style={background ? { background } : undefined}
    >
      {text}
    </code>
  );
}

// ---------------------------------------------------------------------------
// Class mode
// ---------------------------------------------------------------------------

function ClassLines({ problem, students, compact = false }: ClassModeProps) {
  const [open, setOpen] = useState<number | null>(null);
  const listId = useId();
  const stateById = new Map(students.map((s) => [s.id, s.state]));

  if (problem.attempted === 0) {
    return (
      <div>
        <ol className="space-y-[5px]">
          {problem.lines.map((line) => (
            <li key={line.index} className="flex items-center gap-3">
              <LineNumber index={line.index} />
              <Code text={line.text} compact={compact} />
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[13px] text-ink-soft">Nobody has tried this problem yet.</p>
      </div>
    );
  }

  return (
    <ol className="space-y-[5px]">
      {problem.lines.map((line) => {
        const heat = classLineHeat(line);
        const background = heatBackground(heat.tone, heat.share);
        const isOpen = open === line.index;
        const canOpen = !compact && heat.struggling.length > 0;
        const summary =
          heat.tone === "wrong"
            ? `${pct(heat.share)} wrong`
            : heat.tone === "right"
              ? `${pct(heat.share)} right`
              : "No answers";
        const detail =
          heat.tone === "wrong"
            ? `${heat.struggling.length} of ${heat.tried}`
            : heat.missing > 0
              ? `${heat.missing} missing`
              : `${heat.tried} students`;

        const row = (
          <>
            <LineNumber index={line.index} />
            <Code text={line.text} background={background} compact={compact} />
            <span className={`flex shrink-0 items-center justify-end gap-2 text-right ${compact ? "w-[84px]" : "w-[188px]"}`}>
              {!compact && heat.struggling.length > 0 && (
                <span className="flex -space-x-[7px]" aria-hidden="true">
                  {heat.struggling.slice(0, MAX_FACES).map((s) => (
                    <span key={s.id} className="rounded-full bg-surface p-[1.5px]">
                      <StatusCharacter state={stateById.get(s.id) ?? "working"} size={18} />
                    </span>
                  ))}
                  {heat.struggling.length > MAX_FACES && (
                    <span className="grid h-[21px] min-w-[21px] place-items-center rounded-full bg-surface-sunk px-1 text-[10.5px] font-semibold text-ink-soft">
                      +{heat.struggling.length - MAX_FACES}
                    </span>
                  )}
                </span>
              )}
              <span className="leading-tight">
                <span className={`block font-semibold tabular-nums text-ink ${compact ? "text-[12px]" : "text-[13px]"}`}>
                  {summary}
                </span>
                {!compact && <span className="block text-[11.5px] text-ink-soft tabular-nums">{detail}</span>}
              </span>
            </span>
          </>
        );

        return (
          <li key={line.index}>
            {canOpen ? (
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${listId}-${line.index}`}
                onClick={() => setOpen(isOpen ? null : line.index)}
                className="group flex w-full items-center gap-3 rounded-[10px] text-left transition-colors hover:bg-surface-sunk/50"
              >
                {row}
              </button>
            ) : (
              <div className="flex items-center gap-3">{row}</div>
            )}
            {canOpen && isOpen && (
              <StrugglingList
                id={`${listId}-${line.index}`}
                students={heat.struggling.map((s) => ({ ...s, state: stateById.get(s.id) ?? "working" }))}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function StrugglingList({
  id,
  students,
}: {
  id: string;
  students: { id: string; name: string; isSimulated: boolean; state: StudentState }[];
}) {
  return (
    <div id={id} className="mt-[6px] mb-[10px] ml-9 rounded-[12px] border border-line bg-surface px-3 py-[10px]">
      <p className="text-[12px] font-medium text-ink-soft">Wrong or partly right on this line</p>
      <ul className="mt-2 flex flex-wrap gap-[6px]">
        {students.map((s) => (
          <li key={s.id}>
            <Link
              href={`/teacher/students/${s.id}`}
              className="flex items-center gap-[6px] rounded-full border border-line bg-surface py-[3px] pr-[10px] pl-[4px] text-[12.5px] font-medium text-ink transition-colors hover:border-ink-faint"
            >
              <StatusCharacter state={s.state} size={18} />
              {s.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Student mode
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<HeatStatus, string> = {
  correct: "Right",
  wrong: "Wrong",
  partial: "Partly right",
  missing: "Missing",
};

function StudentLines({ problem, progress }: StudentModeProps) {
  return (
    <ol className="space-y-[5px]">
      {problem.lines.map((line) => {
        const status = progress.lines[line.index] ?? null;
        const heat = studentLineHeat(status);
        return (
          <li key={line.index} className="flex items-center gap-3">
            <LineNumber index={line.index} />
            <Code text={line.text} background={heatBackground(heat.tone, heat.share)} />
            <span
              className={`w-[96px] shrink-0 text-right text-[12.5px] font-semibold ${
                status === null || status === "missing" ? "text-ink-soft" : "text-ink"
              }`}
            >
              {status === null ? "Not yet" : STATUS_LABEL[status]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Legend of the colours, to sit under a heatmap. */
export function HeatLegend({ mode }: { mode: "class" | "student" }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-soft">
      <span className="flex items-center gap-[6px]">
        <span
          aria-hidden="true"
          className="h-[10px] w-[22px] rounded-full"
          style={{ background: heatBackground("wrong", 0.8) }}
        />
        Wrong
      </span>
      <span className="flex items-center gap-[6px]">
        <span
          aria-hidden="true"
          className="h-[10px] w-[22px] rounded-full"
          style={{ background: heatBackground("right", 0.8) }}
        />
        Right
      </span>
      <span>{mode === "class" ? "Stronger colour = more students." : "Latest answer on each line."}</span>
    </p>
  );
}
