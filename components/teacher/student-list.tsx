/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import Link from "next/link";
import { useState } from "react";

import {
  HINT_STREAK_THRESHOLD,
  type ClassStudent,
  type HeatmapData,
  type HeatmapProblem,
  type StudentProblemProgress,
  type StudentState,
} from "@/lib/contracts";
import { STATE_ORDER, sortByPosition, sortStudents, stateCounts } from "@/lib/teacher/aggregate";

import { Bulb, ChevronRight } from "./icons";
import { STATE_LABEL, StatusCharacter } from "./status-character";
import { Card, SimulatedTag } from "./ui";

type Filter = StudentState | "all";

/**
 * Students of the class in the active session: who answered first (stuck on
 * top), then those who have not started. Filter by state; each row opens
 * the student's problems.
 */
export function StudentList({ heatmap }: { heatmap: HeatmapData }) {
  const [filter, setFilter] = useState<Filter>("all");
  const counts = stateCounts(heatmap.students);
  const problems = sortByPosition(heatmap.problems);
  const students = sortStudents(heatmap.students).filter((s) => filter === "all" || s.state === filter);

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: heatmap.students.length },
    ...STATE_ORDER.map((state) => ({ value: state, label: STATE_LABEL[state], count: counts[state] })),
  ];

  return (
    <div>
      <div role="group" aria-label="Filter by state" className="mb-4 flex flex-wrap gap-2">
        {filters.map(({ value, label, count }) => {
          const active = filter === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(value)}
              disabled={count === 0 && value !== "all"}
              className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-semibold transition-[background-color,border-color,color] duration-160 ease-calm disabled:cursor-not-allowed disabled:opacity-45 ${
                active
                  ? "border-ink bg-ink text-surface"
                  : "border-line bg-surface text-ink-soft hover:border-ink-faint hover:text-ink"
              }`}
            >
              {value !== "all" && <StatusCharacter state={value} size={18} />}
              {label}
              <span className={`tabular-nums ${active ? "text-surface/70" : "text-ink-faint"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        {students.length === 0 ? (
          <p className="px-6 py-10 text-center text-[14px] text-ink-soft">No students in this state right now.</p>
        ) : (
          <ul className="divide-y divide-line">
            {students.map((student) => (
              <li key={student.id}>
                <StudentRow student={student} problems={problems} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function describe(student: ClassStudent, problems: HeatmapProblem[]): string {
  if (student.state === "not_started") return "Has not answered yet";
  const solved = student.problems.filter((p) => p.solved).length;
  if (student.state === "stuck") {
    const stuckOn = student.problems.find((p) => !p.solved && p.wrongStreak >= HINT_STREAK_THRESHOLD);
    const title = problems.find((p) => p.id === stuckOn?.problemId)?.title;
    if (title) return `Stuck on "${title}" · ${stuckOn!.wrongStreak} wrong in a row`;
  }
  return `${solved} of ${problems.length} solved`;
}

/** The problem a personal hint helps most: the one they are stuck on, else the first unsolved one they tried. */
function hintTarget(student: ClassStudent): string | null {
  const unsolved = student.problems.filter((p) => p.attempted && !p.solved);
  if (unsolved.length === 0) return null;
  return [...unsolved].sort((a, b) => b.wrongStreak - a.wrongStreak)[0].problemId;
}

function StudentRow({ student, problems }: { student: ClassStudent; problems: HeatmapProblem[] }) {
  const progressById = new Map(student.problems.map((p) => [p.problemId, p]));
  const target = hintTarget(student);
  const stuck = student.state === "stuck";
  return (
    // The whole row opens the student (stretched link); "Hint" sits above it.
    <div className="group relative flex items-center gap-4 px-5 py-[14px] transition-[background-color] duration-160 ease-calm hover:bg-surface-sunk/45">
      <StatusCharacter
        state={student.state}
        size={38}
        className="shrink-0 transition-[rotate] duration-320 ease-calm group-hover:-rotate-6"
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <Link
            href={`/teacher/students/${student.id}`}
            className="truncate text-[15px] font-semibold text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ink"
          >
            {student.name}
          </Link>
          {student.isSimulated && <SimulatedTag />}
        </span>
        <span className="mt-[2px] block truncate text-[13px] text-ink-soft">
          <span className="font-medium text-ink">{STATE_LABEL[student.state]}</span> · {describe(student, problems)}
        </span>
      </span>
      <ProgressStrip problems={problems} progressById={progressById} />
      {target && (
        <Link
          href={`/teacher/students/${student.id}#hint-${encodeURIComponent(target)}`}
          aria-label={`Send ${student.name} a hint`}
          className={`relative z-10 inline-flex h-8 shrink-0 items-center gap-[6px] rounded-full border px-3 text-[12.5px] font-semibold transition-[background-color,border-color,color] duration-160 ease-calm ${
            stuck
              ? "border-ink bg-ink text-surface hover:bg-[#2a2a2a]"
              : "border-line bg-surface text-ink hover:border-ink-faint"
          }`}
        >
          <Bulb className="size-[14px]" />
          Hint
        </Link>
      )}
      <ChevronRight className="size-4 shrink-0 text-ink-faint transition-[color,translate] duration-160 ease-calm group-hover:translate-x-[2px] group-hover:text-ink" />
    </div>
  );
}

function squareClass(progress: StudentProblemProgress | undefined): string {
  if (!progress?.attempted) return "border border-dashed border-line bg-transparent";
  if (progress.solved) return "bg-heat-right";
  if (progress.lines.some((l) => l === "wrong" || l === "partial")) return "bg-heat-wrong";
  return "border border-ink-faint bg-surface";
}

const SQUARE_TEXT = (progress: StudentProblemProgress | undefined) =>
  !progress?.attempted
    ? "not tried"
    : progress.solved
      ? "solved"
      : progress.lines.some((l) => l === "wrong" || l === "partial")
        ? "has wrong lines"
        : "in progress";

/** One square per session problem: solved, with wrong lines, in progress or not tried. */
function ProgressStrip({
  problems,
  progressById,
}: {
  problems: HeatmapProblem[];
  progressById: Map<string, StudentProblemProgress>;
}) {
  return (
    <span className="hidden shrink-0 items-center gap-[5px] sm:flex">
      {problems.map((problem) => {
        const progress = progressById.get(problem.id);
        return (
          <span
            key={problem.id}
            title={`${problem.title}: ${SQUARE_TEXT(progress)}`}
            className={`size-[14px] rounded-[4px] ${squareClass(progress)}`}
          >
            <span className="sr-only">
              {problem.title}: {SQUARE_TEXT(progress)}.
            </span>
          </span>
        );
      })}
    </span>
  );
}
