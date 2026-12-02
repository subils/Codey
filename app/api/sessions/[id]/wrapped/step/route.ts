import { fail, ok } from "@/lib/api-response";
import { Uuid, WrappedStepInput, type WrappedStepData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { requireSessionAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { ensureWrappedRow } from "@/lib/wrapped/load";

/**
 * POST /api/sessions/[id]/wrapped/step
 * The teacher shows another card of the Wrapped (students follow it with
 * their polling) or ends it (`finished: true`: students go back to waiting).
 * No AI, one write.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const body = await readJson(request);
    if (body === null) return fail("Send the step as JSON.");
    const parsed = WrappedStepInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error));

    const db = getSupabase();
    const { data: session, error: sessionError } = await db
      .from("sessions")
      .select("status")
      .eq("id", id)
      .maybeSingle<{ status: string }>();
    if (sessionError) throw sessionError;
    if (!session) return fail("Unknown session.", 404);
    if (session.status !== "closed") return fail("The Wrapped opens when the session is closed.", 409);
    await ensureWrappedRow(db, id);

    const changes: Record<string, unknown> = { step: parsed.data.step, updated_at: new Date().toISOString() };
    if (parsed.data.finished !== undefined) changes.finished = parsed.data.finished;
    const { data, error } = await db
      .from("session_wrapped")
      .update(changes)
      .eq("session_id", id)
      .select("step, finished, hide_names, revision")
      .single<{ step: number; finished: boolean; hide_names: boolean; revision: number }>();
    if (error) throw error;

    return ok<WrappedStepData>({ step: data.step, finished: data.finished, hideNames: data.hide_names, revision: data.revision });
  } catch (error) {
    return routeError(error, "sessions/wrapped/step");
  }
}
