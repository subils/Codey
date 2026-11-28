/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import Link from "next/link";
import type { ReactNode } from "react";

import {
  HINT_STREAK_THRESHOLD,
  type ClassStudent,
  type HeatmapProblem,
  type StudentProblemProgress,
} from "@/lib/contracts";

import { HeatmapLines } from "./heatmap-lines";
import { ArrowRight, Bulb } from "./icons";
import { Card, TopicChip, TypeChip, buttonQuiet } from "./ui";

type ProblemCardProps = (
  | { mode: "class"; problem: HeatmapProblem; students: readonly ClassStudent[]; compact?: boolean }
  | { mode: "student"; problem: HeatmapProblem; progress: StudentProblemProgress }
) & {
  /** Under the heatmap: the hint actions of the card. */
  footer?: ReactNode;
  id?: string;
};

/**
 * A session problem with its heatmap: the class average (Topics, Overall
 * performance) or one student's lines (student page). The title opens the
 * problem page, where Students and Topics meet.
 */
export function ProblemCard(props: ProblemCardProps) {
  const { problem, footer, id } = props;
  return (
    <Card id={id} className="flex scroll-mt-6 flex-col px-5 pt-5 pb-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[16.5px] leading-[1.25] font-semibold tracking-[-0.01em]">
            <Link
              href={`/teacher/problems/${problem.id}`}
              className="group inline-flex items-center gap-[6px] text-ink decoration-line underline-offset-4 hover:underline"
            >
              {problem.title}
              <ArrowRight className="size-[14px] text-ink-faint transition-[color,translate] duration-160 ease-calm group-hover:translate-x-[2px] group-hover:text-ink" />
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
        <div className="mb-4">
          <HeatmapLines mode="class" problem={problem} students={props.students} compact={props.compact} />
        </div>
      ) : (
        <HeatmapLines mode="student" problem={problem} progress={props.progress} />
      )}
      {footer ??
        (props.mode === "class" && (
          <div className="mt-auto flex items-center justify-end border-t border-line pt-3">
            <Link href={`/teacher/problems/${problem.id}#class-hint`} className={`${buttonQuiet} -mr-2 -mb-1`}>
              <Bulb className="size-[14px]" />
              Send a hint
            </Link>
          </div>
        ))}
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
