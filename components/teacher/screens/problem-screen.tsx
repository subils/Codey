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

import { HINT_STREAK_THRESHOLD, type HeatStatus } from "@/lib/contracts";
import { findProblem, studentLineHeat, studentsOfProblem, type ProblemStudent } from "@/lib/teacher/aggregate";
import { TOPIC_LOOK } from "@/lib/teacher/topics";

import { ClassHintPanel } from "../class-hint-panel";
import { HeatLegend, HeatmapLines, heatBackground } from "../heatmap-lines";
import { ChevronRight } from "../icons";
import { SessionGate } from "../session-gate";
import { StatusCharacter } from "../status-character";
import { Card, Notice, PageHeader, SimulatedTag, TopicChip, TypeChip } from "../ui";

/**
 * One problem of the session: the class average heatmap, who tried it (each
 * opens that student) and the class-wide hint panel. Reached from Students,
 * Topics and Overall performance.
 */
export function ProblemScreen({ problemId }: { problemId: string }) {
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
        const sent = heatmap.classHints.filter((h) => h.problemId === problem.id);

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

            <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <Card className="overflow-hidden">
                <h2 className="border-b border-line px-5 py-4 text-[16px] font-semibold text-ink">
                  Students who tried it <span className="font-medium text-ink-faint tabular-nums">{rows.length}</span>
                </h2>
                {rows.length === 0 ? (
                  <p className="px-5 py-8 text-[14px] text-ink-soft">Nobody has tried this problem yet.</p>
                ) : (
                  <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
                    {rows.map((row) => (
                      <li key={row.student.id}>
                        <ProblemStudentRow row={row} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <ClassHintPanel problem={problem} sent={sent} />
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

function ProblemStudentRow({ row }: { row: ProblemStudent }) {
  const { student, progress } = row;
  const status = progress.solved
    ? "Solved"
    : progress.wrongStreak >= HINT_STREAK_THRESHOLD
      ? `${progress.wrongStreak} wrong in a row`
      : "Working on it";
  return (
    <Link
      href={`/teacher/students/${student.id}`}
      className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-sunk/45 focus-visible:-outline-offset-2"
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
      <ChevronRight className="size-4 shrink-0 text-ink-faint group-hover:text-ink" />
    </Link>
  );
}
