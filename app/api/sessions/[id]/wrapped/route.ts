import { fail, ok } from "@/lib/api-response";
import { Uuid, WrappedSettingsInput, type WrappedData, type WrappedSettingsData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { canAccessSession, getStudentId, requireSessionAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { ensureWrappedRow, getWrapped, loadSession, loadWrappedRow } from "@/lib/wrapped/load";

/** The first teacher call writes the texts with the AI (one call, cached). */
export const maxDuration = 60;

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/sessions/[id]/wrapped
 * The Wrapped of a CLOSED session: the teacher, or a student of its class.
 * Students never trigger the AI: they read the cached texts, or Codey's
 * templates until the teacher has opened it. Names stay on the server when
 * the teacher hides them.
 */
export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);

    // A teacher only for the sessions of their own classes (admin: every one).
    const teacher = await canAccessSession(id);
    const studentId = teacher ? null : await getStudentId();
    if (!teacher && !studentId) return fail("Join a class first.", 401);

    const db = getSupabase();
    const session = await loadSession(db, id);
    if (!session) return fail("Unknown session.", 404);

    if (studentId) {
      const { data: student, error } = await db
        .from("students")
        .select("class_id")
        .eq("id", studentId)
        .maybeSingle<{ class_id: string }>();
      if (error) throw error;
      if (!student || student.class_id !== session.classId) return fail("Unknown session.", 404);
    }
    if (session.status !== "closed") return fail("The Wrapped opens when the session is closed.", 409);

    const row = teacher ? await ensureWrappedRow(db, id) : await loadWrappedRow(db, id);
    if (!row) return fail("This session has no Wrapped.", 404);

    const data = await getWrapped(
      session,
      row,
      teacher ? { kind: "teacher" } : { kind: "student", studentId: studentId! },
      { generate: teacher },
    );
    return ok<WrappedData>(data);
  } catch (error) {
    return routeError(error, "sessions/wrapped");
  }
}

/**
 * PATCH /api/sessions/[id]/wrapped
 * The teacher hides every name or picks another blooper (-1 = none). Bumps
 * the revision so the students reload the Wrapped. Returns the teacher view.
 */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const body = await readJson(request);
    if (body === null) return fail("Send the settings as JSON.");
    const parsed = WrappedSettingsInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error));

    const db = getSupabase();
    const session = await loadSession(db, id);
    if (!session) return fail("Unknown session.", 404);
    if (session.status !== "closed") return fail("The Wrapped opens when the session is closed.", 409);
    const row = await ensureWrappedRow(db, id);

    const changes: Record<string, unknown> = { revision: row.revision + 1, updated_at: new Date().toISOString() };
    if (parsed.data.hideNames !== undefined) changes.hide_names = parsed.data.hideNames;
    if (parsed.data.blooperChoice !== undefined) changes.blooper_choice = parsed.data.blooperChoice;
    const { error } = await db.from("session_wrapped").update(changes).eq("session_id", id);
    if (error) throw error;

    const updated = await loadWrappedRow(db, id);
    if (!updated) return fail("Unknown session.", 404);
    return ok<WrappedSettingsData>(await getWrapped(session, updated, { kind: "teacher" }, { generate: false }));
  } catch (error) {
    return routeError(error, "sessions/wrapped:patch");
  }
}
