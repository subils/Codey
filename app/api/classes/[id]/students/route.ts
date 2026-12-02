import { fail, ok } from "@/lib/api-response";
import { Uuid, type ClassStudentsData } from "@/lib/contracts";
import { routeError } from "@/lib/route-errors";
import { requireClassAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

type StudentRow = { id: string; name: string; is_simulated: boolean };

/**
 * GET /api/classes/[id]/students
 * Every student of the class, newest first. The dashboard polls it while
 * there is no active session, so the teacher sees who has joined (a waiting
 * room) before opening one. Names only: no progress, no memory.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown class.", 404);
    const denied = await requireClassAccess(id);
    if (denied) return denied;

    const db = getSupabase();
    const { data: cls, error: classError } = await db.from("classes").select("id").eq("id", id).maybeSingle();
    if (classError) throw classError;
    if (!cls) return fail("Unknown class.", 404);

    const { data, error } = await db
      .from("students")
      .select("id, name, is_simulated")
      .eq("class_id", id)
      .order("created_at", { ascending: false })
      .returns<StudentRow[]>();
    if (error) throw error;

    return ok<ClassStudentsData>(data.map((s) => ({ id: s.id, name: s.name, isSimulated: s.is_simulated })));
  } catch (error) {
    return routeError(error, "classes/students");
  }
}
