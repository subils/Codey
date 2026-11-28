import { fail, ok } from "@/lib/api-response";
import { TeacherLoginInput, type TeacherLoginData } from "@/lib/contracts";
import { clientKey, firstIssue, readJson, routeError } from "@/lib/route-errors";
import {
  clearLoginFailures,
  isLoginLocked,
  isValidTeacherPin,
  recordLoginFailure,
  setTeacherSession,
} from "@/lib/session";

/** POST /api/teacher/login { pin } → sets the signed teacher cookie. */
export async function POST(request: Request) {
  try {
    const client = clientKey(request);
    if (isLoginLocked(client)) {
      return fail("Too many wrong PINs. Wait a few minutes and try again.", 429);
    }

    const body = await readJson(request);
    if (body === null) return fail("Send the PIN as JSON.", 400);

    const parsed = TeacherLoginInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);

    if (!isValidTeacherPin(parsed.data.pin)) {
      recordLoginFailure(client);
      // Small delay slows down PIN guessing without bothering a real teacher.
      await new Promise((resolve) => setTimeout(resolve, 400));
      return fail("That PIN is not correct.", 401);
    }

    clearLoginFailures(client);
    await setTeacherSession();
    return ok<TeacherLoginData>({ authenticated: true });
  } catch (error) {
    return routeError(error, "teacher/login");
  }
}
