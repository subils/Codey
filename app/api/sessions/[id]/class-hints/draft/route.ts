import type { ClassHintInput } from "@/lib/ai/class-hint";
import { generateClassHintDraft } from "@/lib/ai/generate-class-hint";
import { fail, ok } from "@/lib/api-response";
import { ClassHintDraftInput, Uuid, type ClassHintDraftData } from "@/lib/contracts";
import { buildHeatmapData } from "@/lib/heatmap";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { requireSessionAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

export const maxDuration = 60;

type ProblemRow = {
  type: "blocks" | "explain";
  statement: string;
  solution_lines: string[] | null;
  code_lines: string[] | null;
  reference_explanations: string[] | null;
  target_misconceptions: string[];
};

/**
 * POST /api/sessions/[id]/class-hints/draft { problemId, studentId? }
 * The AI drafts one hint for the whole class from the lines it fails most on
 * this problem and the misconceptions seen; with `studentId`, a personal hint
 * from that student's own lines and misconceptions. NOT stored and NOT sent: the
 * teacher edits it and sends it with POST /class-hints. Passes the
 * anti-solution guard (lib/ai/class-hint.ts); if two drafts leak, 502 and
 * the teacher writes their own.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const body = await readJson(request);
    if (body === null) return fail("Send the problem as JSON.", 400);
    const parsed = ClassHintDraftInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const { problemId, studentId } = parsed.data;

    const [heatmap, problemRes] = await Promise.all([
      buildHeatmapData(id),
      getSupabase()
        .from("problems")
        .select("type, statement, solution_lines, code_lines, reference_explanations, target_misconceptions")
        .eq("id", problemId)
        .maybeSingle<ProblemRow>(),
    ]);
    if (problemRes.error) throw problemRes.error;
    if (!heatmap) return fail("Unknown session.", 404);
    const onHeatmap = heatmap.problems.find((p) => p.id === problemId);
    const problem = problemRes.data;
    if (!onHeatmap || !problem) return fail("That problem is not part of this session.", 404);

    const student = studentId ? heatmap.students.find((s) => s.id === studentId) : undefined;
    if (studentId && !student) return fail("That student is not in this class.", 404);
    const own = student?.problems.find((p) => p.problemId === problemId);

    const seen = student
      ? heatmap.misconceptions.filter((m) => m.students.some((s) => s.id === student.id))
      : heatmap.misconceptions;
    const targeted = seen.filter((m) => problem.target_misconceptions.includes(m.code));
    const sentHere = heatmap.classHints.filter(
      (h) => h.problemId === problemId && (h.studentId === null || h.studentId === studentId),
    );
    const input: ClassHintInput = {
      audience: student ? "student" : "class",
      type: problem.type,
      statement: problem.statement,
      codeLines: (problem.type === "blocks" ? problem.solution_lines : problem.code_lines) ?? [],
      referenceExplanations: problem.reference_explanations ?? [],
      lines: own
        ? own.lines.map((status) => ({
            wrong: status === "wrong" ? 1 : 0,
            missing: status === "missing" ? 1 : 0,
            partial: status === "partial" ? 1 : 0,
            correct: status === "correct" ? 1 : 0,
          }))
        : onHeatmap.lines,
      attempted: student ? 1 : onHeatmap.attempted,
      misconceptions: (targeted.length > 0 ? targeted : seen).map((m) => ({
        code: m.code,
        description: m.description,
        studentCount: m.students.length,
      })),
      previousHints: sentHere.reverse().map((h) => h.text),
    };

    const text = await generateClassHintDraft(input);
    if (!text) return fail("Codey could not draft a hint that keeps the answer hidden. Write your own.", 502);
    return ok<ClassHintDraftData>({ problemId, text });
  } catch (error) {
    return routeError(error, "sessions/class-hints/draft");
  }
}
