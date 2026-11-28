/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { AnnouncementComposer } from "../announcement-composer";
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
          <AnnouncementComposer />
          <StudentList heatmap={heatmap} />
        </>
      )}
    </SessionGate>
  );
}
