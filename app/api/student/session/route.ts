import { fail, ok } from "@/lib/api-response";
import {
  deriveVariables,
  type StudentProblem,
  type StudentSessionData,
  type Topic,
  type TopicId,
} from "@/lib/contracts";
import { routeError } from "@/lib/route-errors";
import { clearStudentSession, getStudentId } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

type StudentRow = { id: string; name: string; class_id: string; classes: { name: string } | null };
type SessionRow = { id: string; topics: { id: TopicId; name: string; position: number } | null };
type SessionProblemRow = {
  position: number;
  problems: {
    id: string;
    type: "blocks" | "explain";
    title: string;
    statement: string;
    difficulty: number;
    solution_lines: string[] | null; // server-side only: used to derive variable names
    code_lines: string[] | null;
  } | null;
};
type ProgressRow = { problem_id: string; solved: boolean; wrong_streak: number; hints_shown: number };

/**
 * GET /api/student/session
 * The active session of the student's class and its problems. NEVER returns
 * solution_lines or reference_explanations: only variable names derived from
 * the solution (blocks) or the code to explain (explain).
 */
export async function GET() {
  try {
    const studentId = await getStudentId();
    if (!studentId) return fail("Join a class first.", 401);

    const db = getSupabase();
    const { data: student, error: studentError } = await db
      .from("students")
      .select("id, name, class_id, classes(name)")
      .eq("id", studentId)
      .maybeSingle<StudentRow>();
    if (studentError) throw studentError;
    if (!student) {
      // The cookie points to a student that no longer exists (e.g. reseeded).
      await clearStudentSession();
      return fail("Join a class first.", 401);
    }

    const base = {
      student: { id: student.id, name: student.name },
      class: { name: student.classes?.name ?? "" },
    };

    const { data: session, error: sessionError } = await db
      .from("sessions")
      .select("id, topics(id, name, position)")
      .eq("class_id", student.class_id)
      .eq("status", "active")
      .maybeSingle<SessionRow>();
    if (sessionError) throw sessionError;
    if (!session || !session.topics) return ok<StudentSessionData>({ ...base, session: null });

    const [{ data: rows, error: problemsError }, { data: progressRows, error: progressError }] = await Promise.all([
      db
        .from("session_problems")
        .select("position, problems(id, type, title, statement, difficulty, solution_lines, code_lines)")
        .eq("session_id", session.id)
        .order("position")
        .returns<SessionProblemRow[]>(),
      db
        .from("student_progress")
        .select("problem_id, solved, wrong_streak, hints_shown")
        .eq("session_id", session.id)
        .eq("student_id", student.id)
        .returns<ProgressRow[]>(),
    ]);
    if (problemsError) throw problemsError;
    if (progressError) throw progressError;

    const progressByProblem = new Map(progressRows.map((p) => [p.problem_id, p]));

    const problems = rows.flatMap<StudentProblem>(({ position, problems: p }) => {
      if (!p) return [];
      const progress = progressByProblem.get(p.id);
      const common = {
        id: p.id,
        title: p.title,
        statement: p.statement,
        difficulty: p.difficulty,
        position,
        progress: {
          solved: progress?.solved ?? false,
          wrongStreak: progress?.wrong_streak ?? 0,
          hintsShown: progress?.hints_shown ?? 0,
        },
      };
      return p.type === "blocks"
        ? [{ ...common, type: "blocks" as const, variables: deriveVariables(p.solution_lines ?? []) }]
        : [{ ...common, type: "explain" as const, codeLines: p.code_lines ?? [] }];
    });

    const topic: Topic = session.topics;
    return ok<StudentSessionData>({ ...base, session: { id: session.id, topic, problems } });
  } catch (error) {
    return routeError(error, "student/session");
  }
}
