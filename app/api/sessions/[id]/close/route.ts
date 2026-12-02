import { fail, ok } from "@/lib/api-response";
import { Uuid, type CloseSessionData } from "@/lib/contracts";
import { routeError } from "@/lib/route-errors";
import { requireSessionAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/**
 * POST /api/sessions/[id]/close
 * Ends the session: students stop seeing it and the class can open a new one.
 * Also opens its Wrapped (a `session_wrapped` row with the close time, still
 * in preview: students wait until the teacher starts it).
 * Idempotent: closing a closed session returns the same result, so a double
 * click is not an error (the Wrapped row is created only once).
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const { data, error } = await getSupabase()
      .from("sessions")
      .update({ status: "closed" })
      .eq("id", id)
      .select("id")
      .maybeSingle<{ id: string }>();
    if (error) throw error;
    if (!data) return fail("Unknown session.", 404);

    const { error: wrappedError } = await getSupabase()
      .from("session_wrapped")
      .upsert({ session_id: data.id }, { onConflict: "session_id", ignoreDuplicates: true });
    if (wrappedError) throw wrappedError;

    return ok<CloseSessionData>({ id: data.id, status: "closed" });
  } catch (error) {
    return routeError(error, "sessions/close");
  }
}
