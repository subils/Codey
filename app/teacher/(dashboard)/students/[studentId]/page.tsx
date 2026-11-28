/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import { StudentScreen } from "@/components/teacher/screens/student-screen";

export default async function StudentPage({ params }: PageProps<"/teacher/students/[studentId]">) {
  const { studentId } = await params;
  return <StudentScreen studentId={decodeURIComponent(studentId)} />;
}
