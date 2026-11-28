"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { HINT_STREAK_THRESHOLD, type BlockStatus, type StudentBlocksProblem } from "@/lib/contracts";
import { evaluateBlocks } from "@/lib/student/api";
import type { Program } from "@/lib/student/blockly-shared";

import { AutoHeight } from "./auto-height";
import { HintDeck, StreakMeter, buildHints, type LiveHint } from "./hints";
import { PythonPanel } from "./python-panel";
import { SampleChip, SheetHeader, type SheetProps, type SheetSignal } from "./sheet";
import { Check, Offline, Retry, Spinner } from "./visuals";

// Blockly only loads on the blocks sheet, and only in the browser.
const BlocksWorkbench = dynamic(() => import("./blocks-workbench"), {
  ssr: false,
  loading: () => <WorkbenchPlaceholder label="Loading the blocks…" />,
});

/** Wait after the last change before asking for an evaluation (docs/PLAN.md). */
const DEBOUNCE_MS = 1200;

type Phase = "empty" | "editing" | "checking" | "checked" | "offline" | "error";

export function BlocksSheet({
  number,
  problem,
  topic,
  studentId,
  preview,
  offline,
  solved,
  hasNext,
  onSolved,
  onNext,
  onSignal,
  mounted,
}: SheetProps<StudentBlocksProblem> & { mounted: boolean }) {
  const [program, setProgram] = useState<Program>({ code: "", lines: [] });
  const [statuses, setStatuses] = useState<Map<string, BlockStatus> | null>(null);
  const [phase, setPhase] = useState<Phase>("empty");
  const [error, setError] = useState<string | null>(null);
  /** Hints the evaluation returned during this visit (the session refresh lists them later). */
  const [liveHints, setLiveHints] = useState<LiveHint[]>([]);
  /** Wrong blocks in a row from the latest evaluation; until then, the session's progress. */
  const [liveStreak, setLiveStreak] = useState<number | null>(null);
  /** A hint just arrived and the student has not placed a right block since. */
  const [stuck, setStuck] = useState(false);
  const [sample, setSample] = useState(false);
  /** Verdict of the latest evaluation (null until the first one). */
  const [latestSolved, setLatestSolved] = useState<boolean | null>(null);

  const seq = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<{ program: Program; addedBlockId: string | null } | null>(null);

  const evaluate = useCallback(async () => {
    const job = pending.current;
    if (!job || job.program.lines.length === 0) return;
    const mine = ++seq.current;
    setPhase("checking");
    setError(null);
    const result = await evaluateBlocks(
      {
        problemId: problem.id,
        kind: "blocks",
        code: job.program.code.slice(0, 8000),
        lines: job.program.lines.slice(0, 80).map((l) => ({ text: l.text.slice(0, 200), blockId: l.blockId })),
        addedBlockId: job.addedBlockId,
      },
      { preview },
    );
    // A newer change was made meanwhile: this answer is stale.
    if (mine !== seq.current) return;
    if (!result.ok) {
      setPhase(result.kind === "offline" ? "offline" : "error");
      setError(result.error);
      return;
    }
    pending.current = null;
    setSample(result.sample);
    setStatuses(new Map(result.data.blocks.map((b) => [b.blockId, b.status])));
    setLiveStreak(result.data.wrongStreak);
    const hint = result.data.hint;
    if (hint) {
      setLiveHints((prev) => [...prev, { text: hint, createdAt: new Date().toISOString(), sample: result.sample }]);
      setStuck(true);
    } else {
      const added = job.addedBlockId ? result.data.blocks.find((b) => b.blockId === job.addedBlockId)?.status : undefined;
      if (result.data.solved || added === "ok") setStuck(false);
    }
    setPhase("checked");
    setLatestSolved(result.data.solved);
    if (result.data.solved) onSolved();
  }, [problem.id, preview, onSolved]);

  const onProgram = useCallback(
    (next: Program, addedBlockId: string | null, reason: "load" | "change") => {
      setProgram(next);
      setStatuses(null);
      window.clearTimeout(timer.current);
      seq.current++; // drop any answer in flight
      if (next.lines.length === 0) {
        pending.current = null;
        setPhase("empty");
        return;
      }
      pending.current = { program: next, addedBlockId };
      setPhase("editing");
      timer.current = window.setTimeout(() => void evaluate(), reason === "load" ? 0 : DEBOUNCE_MS);
    },
    [evaluate],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Back online: check what was built while offline.
  useEffect(() => {
    if (!offline && phase === "offline" && pending.current) void evaluate();
  }, [offline, phase, evaluate]);

  const incorrect = statuses ? [...statuses.values()].filter((s) => s === "incorrect").length : 0;
  const hints = useMemo(() => buildHints(problem, liveHints), [problem, liveHints]);
  // The API restarts the streak once it reaches the threshold (a hint was sent or attempted).
  const rawStreak = liveStreak ?? problem.progress.wrongStreak;
  const streak = rawStreak >= HINT_STREAK_THRESHOLD ? 0 : rawStreak;
  // Solved before, but the blocks on screen were changed since: show their state.
  const showSolved = solved && latestSolved !== false;

  const signal: SheetSignal = showSolved ? "solved" : stuck ? "stuck" : streak >= HINT_STREAK_THRESHOLD - 1 ? "worried" : "calm";
  useEffect(() => onSignal(problem.id, signal), [onSignal, problem.id, signal]);

  const status = (() => {
    if (phase === "checking")
      return (
        <>
          <Spinner /> Checking your blocks…
        </>
      );
    if (phase === "offline" || (offline && phase === "editing"))
      return (
        <span className="flex items-center gap-2 font-medium text-ink">
          <Offline className="size-4" /> Offline: we&apos;ll check when you&apos;re back
        </span>
      );
    if (phase === "error")
      return (
        <span className="flex items-center gap-3">
          <span className="max-w-[28ch] text-right text-[#A3330B]">{error}</span>
          <button
            type="button"
            onClick={() => void evaluate()}
            className="flex h-8 items-center gap-[6px] rounded-full border border-line bg-surface px-3 font-medium text-ink hover:border-ink"
          >
            <Retry className="size-[14px]" /> Retry
          </button>
        </span>
      );
    if (showSolved && phase !== "editing")
      return (
        <span className="flex items-center gap-[6px] font-medium text-[#0A6B36]">
          <Check className="size-4" /> Solved
        </span>
      );
    if (phase === "empty") return "Drag a block from the left to start";
    if (phase === "editing") return "Building…";
    return (
      <span className="flex items-center gap-3">
        {sample && <SampleChip />}
        {incorrect === 0 ? "Checked: nothing to fix so far" : `Checked: ${incorrect} ${incorrect === 1 ? "block needs" : "blocks need"} another look`}
      </span>
    );
  })();

  return (
    <div className="flex h-full min-h-0 flex-col px-8 pt-7 pb-6">
      <SheetHeader
        number={number}
        problem={problem}
        solved={solved}
        status={status}
        extra={
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-ink-faint">
            Your variables
            {problem.variables.map((v) => (
              <span key={v} className="rounded-[8px] bg-[#E3F4FF] px-[9px] py-[3px] font-mono text-[13px] text-ink">
                {v}
              </span>
            ))}
          </div>
        }
      />
      <div className="mt-5 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(320px,400px)] gap-4">
        <div className="student-workbench relative min-h-0 overflow-hidden rounded-[18px] border border-line bg-surface">
          {mounted ? (
            <BlocksWorkbench
              storageKey={`codey.blocks.${studentId}.${problem.id}`}
              topic={topic}
              variables={problem.variables}
              statuses={statuses}
              onProgram={onProgram}
            />
          ) : (
            <WorkbenchPlaceholder label="The blocks load when you open this problem." />
          )}
        </div>
        {/* Hints sit at the top of the right column, at eye level beside the blocks. */}
        <div className="flex min-h-0 flex-col">
          <AutoHeight className="flex-none">
            {(hints.length > 0 || !showSolved) && (
              <div className="flex flex-col gap-2 pb-3">
                <HintDeck items={hints} />
                {!showSolved && <StreakMeter streak={streak} threshold={HINT_STREAK_THRESHOLD} hasHints={hints.length > 0} />}
              </div>
            )}
          </AutoHeight>
          <PythonPanel lines={program.lines} statuses={statuses} solved={showSolved} hasNext={hasNext} onNext={onNext} />
        </div>
      </div>
    </div>
  );
}

function WorkbenchPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-full">
      <div className="w-[200px] flex-none border-r border-line bg-surface" />
      <div className="student-dots flex flex-1 items-center justify-center text-[14px] text-ink-soft">{label}</div>
    </div>
  );
}
