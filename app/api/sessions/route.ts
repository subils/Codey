/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. It is a placeholder on
 * purpose and Alex is building it. If your task depends on it, stop and ask
 * Alex first. Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts.
 */

import { fail } from "@/lib/api-response";
import { requireTeacher } from "@/lib/session";

// POST /api/sessions { classId, topicId }: starts a session; the AI (selectProblems) picks the problems.
const NOT_READY = "This part of the teacher view is not available yet.";

export async function POST() {
  const denied = await requireTeacher();
  if (denied) return denied;
  // TODO(alex): implement
  return fail(NOT_READY, 501);
}

