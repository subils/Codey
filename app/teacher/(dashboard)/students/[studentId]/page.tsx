/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import { StudentScreen } from "@/components/teacher/screens/student-screen";

export default async function StudentPage({ params }: PageProps<"/teacher/students/[studentId]">) {
  const { studentId } = await params;
  return <StudentScreen studentId={decodeURIComponent(studentId)} />;
}
