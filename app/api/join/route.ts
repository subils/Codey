import { fail, ok } from "@/lib/api-response";
import { JoinInput, type JoinData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { setStudentSession } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

type StudentRow = { id: string; name: string; is_simulated: boolean };

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/**
 * POST /api/join { joinCode, name }
 * Creates the student, or recognises them if the name already exists in the
 * class (same name + same class = same student, so memory carries over), and
 * sets the signed student cookie.
 */
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    if (body === null) return fail("Send the class code and your name as JSON.", 400);

    const parsed = JoinInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const { joinCode, name } = parsed.data;

    const db = getSupabase();
    const { data: cls, error: classError } = await db
      .from("classes")
      .select("id, name")
      .eq("join_code", joinCode)
      .maybeSingle<{ id: string; name: string }>();
    if (classError) throw classError;
    if (!cls) return fail("No class uses that code. Check it with your teacher.", 404);

    const findStudent = async () => {
      const { data, error } = await db
        .from("students")
        .select("id, name, is_simulated")
        .eq("class_id", cls.id)
        .returns<StudentRow[]>();
      if (error) throw error;
      return data.find((student) => sameName(student.name, name)) ?? null;
    };

    let student = await findStudent();
    let returning = student !== null;

    // Demo students are simulated: a real person cannot take one over.
    if (student?.is_simulated) {
      return fail("That name is already taken in this class. Add your surname initial.", 409);
    }

    if (!student) {
      // Flood brake: at most 40 new students per class per minute.
      const { count: joinedLastMinute, error: countError } = await db
        .from("students")
        .select("id", { count: "exact", head: true })
        .eq("class_id", cls.id)
        .gte("created_at", new Date(Date.now() - 60_000).toISOString());
      if (countError) throw countError;
      if ((joinedLastMinute ?? 0) >= 40) {
        return fail("Too many people are joining right now. Try again in a minute.", 429);
      }

      const { data, error } = await db
        .from("students")
        .insert({ class_id: cls.id, name })
        .select("id, name, is_simulated")
        .single<StudentRow>();
      if (error?.code === "23505") {
        // Same name joined at the same moment: use that row.
        student = await findStudent();
        returning = true;
      } else if (error) {
        throw error;
      } else {
        student = data;
      }
    }
    if (!student) throw new Error("Student not found after insert conflict");

    await setStudentSession(student.id);
    return ok<JoinData>({
      student: { id: student.id, name: student.name },
      class: { name: cls.name },
      returning,
    });
  } catch (error) {
    return routeError(error, "join");
  }
}
