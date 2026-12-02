import { fail, ok } from "@/lib/api-response";
import { TeacherClassLoginInput, type TeacherClassLoginData } from "@/lib/contracts";
import { clientKey, firstIssue, readJson, routeError } from "@/lib/route-errors";
import {
  addTeacherClass,
  clearLoginFailures,
  isLoginLocked,
  isValidClassTeacherKey,
  recordLoginFailure,
} from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

const WRONG = "That class code and teacher key do not match.";

/**
 * POST /api/teacher/class-login { joinCode, key }
 * A teacher gets back into their class from any device with its join code
 * and its teacher key (lib/teacher/access.ts). The class is added to this
 * browser's teacher cookie. Same brute-force brake as the PIN, and the same
 * answer for an unknown code and a wrong key.
 */
export async function POST(request: Request) {
  try {
    const client = clientKey(request);
    if (isLoginLocked(client)) {
      return fail("Too many wrong tries. Wait a few minutes and try again.", 429);
    }

    const body = await readJson(request);
    if (body === null) return fail("Send the class code and key as JSON.", 400);

    const parsed = TeacherClassLoginInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);

    const { data: cls, error } = await getSupabase()
      .from("classes")
      .select("id")
      .eq("join_code", parsed.data.joinCode)
      .maybeSingle<{ id: string }>();
    if (error) throw error;

    if (!cls || !isValidClassTeacherKey(cls.id, parsed.data.key)) {
      recordLoginFailure(client);
      // Small delay slows down guessing without bothering a real teacher.
      await new Promise((resolve) => setTimeout(resolve, 400));
      return fail(WRONG, 401);
    }

    clearLoginFailures(client);
    await addTeacherClass(cls.id);
    return ok<TeacherClassLoginData>({ classId: cls.id });
  } catch (error) {
    return routeError(error, "teacher/class-login");
  }
}
