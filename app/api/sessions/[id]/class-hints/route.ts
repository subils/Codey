import { compact, leaksSolution } from "@/lib/ai/guard";
import { fail, ok } from "@/lib/api-response";
import { SendClassHintInput, Uuid, type SendClassHintData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { requireTeacher } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { loadSessionState } from "@/lib/teacher/sessions";

type HintRow = { id: string; problem_id: string; text: string; source: "ai" | "teacher"; created_at: string };

/**
 * POST /api/sessions/[id]/class-hints { problemId, text, source }
 * Sends a hint to every student of the active session on one of its
 * problems (they see it on their next refresh). Only the teacher sends it:
 * an AI draft is just a starting point they edited and chose to send.
 * Rejected (400) if it contains a line of the solution students cannot
 * already read in the statement.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const denied = await requireTeacher();
    if (denied) return denied;

    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);

    const body = await readJson(request);
    if (body === null) return fail("Send the hint as JSON.", 400);
    const parsed = SendClassHintInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const { problemId, text, source } = parsed.data;

    const session = await loadSessionState(id);
    if (!session) return fail("Unknown session.", 404);
    if (session.status !== "active") return fail("This session is closed.", 409);
    if (!session.problems.some((p) => p.problemId === problemId)) {
      return fail("That problem is not part of this session.", 404);
    }

    const db = getSupabase();
    const { data: problem, error: problemError } = await db
      .from("problems")
      .select("type, statement, solution_lines")
      .eq("id", problemId)
      .maybeSingle<{ type: "blocks" | "explain"; statement: string; solution_lines: string[] | null }>();
    if (problemError) throw problemError;
    if (!problem) return fail("That problem is not part of this session.", 404);

    if (problem.type === "blocks") {
      const statement = compact(problem.statement);
      const unseen = (problem.solution_lines ?? []).filter((line) => !statement.includes(compact(line)));
      if (leaksSolution(text, unseen)) {
        return fail("This hint gives away a line of the solution. Rewrite it so students still have to think.", 400);
      }
    }

    const { data, error } = await db
      .from("class_hints")
      .insert({ session_id: id, problem_id: problemId, text, source })
      .select("id, problem_id, text, source, created_at")
      .single<HintRow>();
    if (error) throw error;

    return ok<SendClassHintData>(
      { id: data.id, problemId: data.problem_id, text: data.text, source: data.source, createdAt: data.created_at },
      201,
    );
  } catch (error) {
    return routeError(error, "sessions/class-hints");
  }
}
