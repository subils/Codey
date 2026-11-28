import { fail, ok } from "@/lib/api-response";
import { Uuid, type CloseSessionData } from "@/lib/contracts";
import { routeError } from "@/lib/route-errors";
import { requireTeacher } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/**
 * POST /api/sessions/[id]/close
 * Ends the session: students stop seeing it and the class can open a new one.
 * Idempotent: closing a closed session returns the same result, so a double
 * click is not an error.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const denied = await requireTeacher();
    if (denied) return denied;

    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);

    const { data, error } = await getSupabase()
      .from("sessions")
      .update({ status: "closed" })
      .eq("id", id)
      .select("id")
      .maybeSingle<{ id: string }>();
    if (error) throw error;
    if (!data) return fail("Unknown session.", 404);

    return ok<CloseSessionData>({ id: data.id, status: "closed" });
  } catch (error) {
    return routeError(error, "sessions/close");
  }
}
