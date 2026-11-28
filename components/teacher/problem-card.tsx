/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import Link from "next/link";

import {
  HINT_STREAK_THRESHOLD,
  type ClassStudent,
  type HeatmapProblem,
  type StudentProblemProgress,
} from "@/lib/contracts";

import { HeatmapLines } from "./heatmap-lines";
import { ArrowRight } from "./icons";
import { Card, TopicChip, TypeChip } from "./ui";

type ProblemCardProps =
  | { mode: "class"; problem: HeatmapProblem; students: readonly ClassStudent[]; compact?: boolean }
  | { mode: "student"; problem: HeatmapProblem; progress: StudentProblemProgress };

/**
 * A session problem with its heatmap: the class average (Topics, Overall
 * performance) or one student's lines (student page). The title opens the
 * problem page, where Students and Topics meet.
 */
export function ProblemCard(props: ProblemCardProps) {
  const { problem } = props;
  return (
    <Card className="px-5 pt-5 pb-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[16.5px] leading-[1.25] font-semibold tracking-[-0.01em]">
            <Link
              href={`/teacher/problems/${problem.id}`}
              className="group inline-flex items-center gap-[6px] text-ink decoration-line underline-offset-4 hover:underline"
            >
              {problem.title}
              <ArrowRight className="size-[14px] text-ink-faint transition-transform group-hover:translate-x-[2px] group-hover:text-ink" />
            </Link>
          </h3>
          <div className="mt-2 flex flex-wrap gap-[6px]">
            <TopicChip topicId={problem.topicId} />
            <TypeChip type={problem.type} />
          </div>
        </div>
        {props.mode === "class" ? <ClassStats problem={problem} /> : <StudentStatus progress={props.progress} />}
      </div>
      {props.mode === "class" ? (
        <HeatmapLines mode="class" problem={problem} students={props.students} compact={props.compact} />
      ) : (
        <HeatmapLines mode="student" problem={problem} progress={props.progress} />
      )}
    </Card>
  );
}

function ClassStats({ problem }: { problem: HeatmapProblem }) {
  return (
    <dl className="flex gap-4 text-right">
      <div>
        <dt className="text-[11.5px] text-ink-soft">Tried</dt>
        <dd className="text-[17px] font-semibold text-ink tabular-nums">{problem.attempted}</dd>
      </div>
      <div>
        <dt className="text-[11.5px] text-ink-soft">Solved</dt>
        <dd className="text-[17px] font-semibold text-ink tabular-nums">{problem.solved}</dd>
      </div>
    </dl>
  );
}

function StudentStatus({ progress }: { progress: StudentProblemProgress }) {
  if (progress.solved) {
    return (
      <span className="rounded-full bg-heat-right/15 px-3 py-[5px] text-[12.5px] font-semibold text-[#0B6B37]">
        Solved
      </span>
    );
  }
  const stuck = progress.wrongStreak >= HINT_STREAK_THRESHOLD;
  return (
    <span className="text-right text-[12.5px] leading-[1.4] text-ink-soft">
      <span className={`block font-semibold ${stuck ? "text-ink" : ""}`}>
        {progress.wrongStreak} wrong in a row
      </span>
      {progress.hintsShown > 0 && (
        <span className="block">
          {progress.hintsShown} {progress.hintsShown === 1 ? "hint" : "hints"} shown
        </span>
      )}
    </span>
  );
}
