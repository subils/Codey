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

// GET /api/classes: classes with their active session. POST /api/classes { name }: creates a class with a join code.
const NOT_READY = "This part of the teacher view is not available yet.";

export async function GET() {
  const denied = await requireTeacher();
  if (denied) return denied;
  // TODO(alex): implement
  return fail(NOT_READY, 501);
}

export async function POST() {
  const denied = await requireTeacher();
  if (denied) return denied;
  // TODO(alex): implement
  return fail(NOT_READY, 501);
}

