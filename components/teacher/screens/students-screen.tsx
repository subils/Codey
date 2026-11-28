/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { SessionGate } from "../session-gate";
import { StudentList } from "../student-list";
import { PageHeader, TopicChip } from "../ui";

/** Students (home of the teacher view). */
export function StudentsScreen() {
  return (
    <SessionGate>
      {(heatmap) => (
        <>
          <PageHeader
            title="Students"
            subtitle={
              <>
                {heatmap.activeStudents} of {heatmap.students.length} have answered in this session. Open a student
                to see their lines on every problem.
              </>
            }
            actions={<TopicChip topicId={heatmap.session.topic.id} />}
          />
          <StudentList heatmap={heatmap} />
        </>
      )}
    </SessionGate>
  );
}
