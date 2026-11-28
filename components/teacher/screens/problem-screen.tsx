/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { HINT_STREAK_THRESHOLD, type ClassHint, type HeatStatus } from "@/lib/contracts";
import { findProblem, hintsFor, studentLineHeat, studentsOfProblem, type ProblemStudent } from "@/lib/teacher/aggregate";
import { TOPIC_LOOK } from "@/lib/teacher/topics";

import { ClassHintPanel } from "../class-hint-panel";
import { HeatLegend, HeatmapLines, heatBackground } from "../heatmap-lines";
import { HintComposer, HintHistory } from "../hint-composer";
import { Bulb, ChevronRight, ClassIcon } from "../icons";
import { SessionGate } from "../session-gate";
import { StatusCharacter } from "../status-character";
import { Card, Collapse, Notice, PageHeader, SimulatedTag, TopicChip, TypeChip, buttonSecondary } from "../ui";

/**
 * One problem of the session: the class average heatmap, who tried it (each
 * opens that student and has its own Hint button for a personal hint) and
 * the class-wide hint panel. Reached from Students, Topics and Overall
 * performance.
 */
export function ProblemScreen({ problemId }: { problemId: string }) {
  const [openHint, setOpenHint] = useState<string | null>(null);

  return (
    <SessionGate>
      {(heatmap) => {
        const problem = findProblem(heatmap, problemId);
        if (!problem) {
          return (
            <>
              <PageHeader title="Problem not found" crumbs={[{ label: "Topics", href: "/teacher/topics" }]} backHref="/teacher/topics" />
              <Notice title="This problem is not in the active session">
                It may belong to an earlier session. Only the active session is shown here.
              </Notice>
            </>
          );
        }
        const rows = studentsOfProblem(heatmap, problem.id);
        const sent = hintsFor(heatmap.classHints, { problemId: problem.id });

        const goToClassHint = () => {
          const panel = document.getElementById("class-hint");
          if (!panel) return;
          panel.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start",
          });
          panel.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
        };

        return (
          <>
            <PageHeader
              crumbs={[
                { label: TOPIC_LOOK[problem.topicId].label, href: `/teacher/topics/${problem.topicId}` },
                { label: problem.title },
              ]}
              backHref={`/teacher/topics/${problem.topicId}`}
              title={problem.title}
              actions={
                <div className="flex items-end gap-6">
                  <dl className="flex gap-6 text-right">
                    <div>
                      <dt className="text-[12px] text-ink-soft">Tried</dt>
                      <dd className="text-[24px] font-semibold text-ink tabular-nums">{problem.attempted}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] text-ink-soft">Solved</dt>
                      <dd className="text-[24px] font-semibold text-ink tabular-nums">{problem.solved}</dd>
                    </div>
                  </dl>
                  <button type="button" onClick={goToClassHint} className={`${buttonSecondary} mb-[2px]`}>
                    <ClassIcon className="size-4" />
                    Hint to the class
                  </button>
                </div>
              }
            >
              <div className="mt-3 flex flex-wrap gap-[6px]">
                <TopicChip topicId={problem.topicId} />
                <TypeChip type={problem.type} />
              </div>
            </PageHeader>

            <Card className="px-5 pt-5 pb-5 sm:px-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-ink">Class heatmap</h2>
                <HeatLegend mode="class" />
              </div>
              <HeatmapLines mode="class" problem={problem} students={heatmap.students} />
              {problem.lines.some((l) => l.wrong + l.partial > 0) && (
                <p className="mt-4 text-[12.5px] text-ink-soft">Click a red line to see who struggles with it.</p>
              )}
            </Card>

            <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <Card className="overflow-hidden">
                <div className="border-b border-line px-5 py-4">
                  <h2 className="text-[16px] font-semibold text-ink">
                    Students who tried it <span className="font-medium text-ink-faint tabular-nums">{rows.length}</span>
                  </h2>
                  {rows.length > 0 && (
                    <p className="mt-[2px] text-[12.5px] text-ink-soft">Hint sends a personal message to that student only.</p>
                  )}
                </div>
                {rows.length === 0 ? (
                  <p className="px-5 py-8 text-[14px] text-ink-soft">Nobody has tried this problem yet.</p>
                ) : (
                  <ul className="max-h-[640px] divide-y divide-line overflow-y-auto overscroll-contain">
                    {rows.map((row) => (
                      <li key={row.student.id}>
                        <ProblemStudentRow
                          row={row}
                          problemId={problem.id}
                          hints={hintsFor(sent, { studentId: row.student.id })}
                          open={openHint === row.student.id}
                          onToggle={() => setOpenHint((id) => (id === row.student.id ? null : row.student.id))}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <ClassHintPanel problem={problem} heatmap={heatmap} sent={sent} />
            </div>
          </>
        );
      }}
    </SessionGate>
  );
}

const LINE_TEXT: Record<HeatStatus, string> = {
  correct: "right",
  wrong: "wrong",
  partial: "partly right",
  missing: "missing",
};

function ProblemStudentRow({
  row,
  problemId,
  hints,
  open,
  onToggle,
}: {
  row: ProblemStudent;
  problemId: string;
  hints: ClassHint[];
  open: boolean;
  onToggle: () => void;
}) {
  const { student, progress } = row;
  const panelId = useId();
  const status = progress.solved
    ? "Solved"
    : progress.wrongStreak >= HINT_STREAK_THRESHOLD
      ? `${progress.wrongStreak} wrong in a row`
      : "Working on it";
  return (
    <div className={`transition-[background-color] duration-320 ease-calm ${open ? "bg-surface-sunk/40" : ""}`}>
      <div className="flex items-center gap-2 pr-3">
        <Link
          href={`/teacher/students/${student.id}`}
          className="group flex min-w-0 flex-1 items-center gap-3 py-3 pl-5 transition-[background-color] duration-160 ease-calm hover:bg-surface-sunk/45 focus-visible:-outline-offset-2"
        >
          <StatusCharacter state={student.state} size={30} className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-[14px] font-semibold text-ink">{student.name}</span>
              {student.isSimulated && <SimulatedTag />}
            </span>
            <span className="block text-[12.5px] text-ink-soft">{status}</span>
          </span>
          {/* the student's lines, top to bottom, as a strip */}
          <span className="flex shrink-0 gap-[3px]">
            {progress.lines.map((line, i) => {
              const heat = studentLineHeat(line);
              return (
                <span
                  key={i}
                  title={`Line ${i + 1}: ${line ? LINE_TEXT[line] : "no answer yet"}`}
                  className="h-[18px] w-[7px] rounded-[3px] border border-line"
                  style={{ background: heatBackground(heat.tone, heat.share) }}
                >
                  <span className="sr-only">
                    Line {i + 1}: {line ? LINE_TEXT[line] : "no answer yet"}.
                  </span>
                </span>
              );
            })}
          </span>
          <ChevronRight className="size-4 shrink-0 text-ink-faint transition-[color,translate] duration-160 ease-calm group-hover:translate-x-[2px] group-hover:text-ink" />
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`Hint for ${student.name}`}
          className={`inline-flex h-8 shrink-0 items-center gap-[6px] rounded-full border px-3 text-[12.5px] font-semibold transition-[background-color,border-color,color] duration-160 ease-calm ${
            open ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink-faint"
          }`}
        >
          <Bulb className="size-[14px]" />
          Hint
          {hints.length > 0 && (
            <span className={`tabular-nums ${open ? "text-surface/70" : "text-ink-faint"}`}>{hints.length}</span>
          )}
        </button>
      </div>
      <Collapse open={open} id={panelId}>
        <div className="px-5 pt-1 pb-4">
          <HintComposer problemId={problemId} student={student} />
          {hints.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-[12.5px] font-semibold text-ink">Sent to {student.name}</p>
              <HintHistory hints={hints} students={[student]} />
            </div>
          )}
        </div>
      </Collapse>
    </div>
  );
}
