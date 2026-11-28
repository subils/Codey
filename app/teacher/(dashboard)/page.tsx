/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import { redirect } from "next/navigation";

/** /teacher opens on the students of the active session. */
export default function TeacherHome() {
  redirect("/teacher/students");
}
