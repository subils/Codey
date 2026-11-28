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

// GET /api/sessions/[id]/heatmap: live heatmap of the session. Queries only, no AI: polled every 3 s.
const NOT_READY = "This part of the teacher view is not available yet.";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireTeacher();
  if (denied) return denied;
  await params; // TODO(alex): implement
  return fail(NOT_READY, 501);
}

