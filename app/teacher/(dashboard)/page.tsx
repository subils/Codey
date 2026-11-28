/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. It is a placeholder on
 * purpose and Alex is building it. If your task depends on it, stop and ask
 * Alex first. Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts.
 */

import { redirect } from "next/navigation";

/** /teacher opens on the students of the active session. */
export default function TeacherHome() {
  redirect("/teacher/students");
}
