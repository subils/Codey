import { fail, ok } from "@/lib/api-response";
import { SendAnnouncementInput, Uuid, type SendAnnouncementData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { requireSessionAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { loadSessionState } from "@/lib/teacher/sessions";

/**
 * POST /api/sessions/[id]/announcements { text }
 * The teacher's message to every student of the active session, wherever
 * they are in the worksheet ("Class ends in 5 minutes"). Not tied to a
 * problem, no AI. Students see it on their next refresh (10 s at most).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const body = await readJson(request);
    if (body === null) return fail("Send the message as JSON.", 400);
    const parsed = SendAnnouncementInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);

    const session = await loadSessionState(id);
    if (!session) return fail("Unknown session.", 404);
    if (session.status !== "active") return fail("This session is closed.", 409);

    const { data, error } = await getSupabase()
      .from("announcements")
      .insert({ session_id: id, text: parsed.data.text })
      .select("id, text, created_at")
      .single<{ id: string; text: string; created_at: string }>();
    if (error) throw error;

    return ok<SendAnnouncementData>({ id: data.id, text: data.text, createdAt: data.created_at }, 201);
  } catch (error) {
    return routeError(error, "sessions/announcements");
  }
}
