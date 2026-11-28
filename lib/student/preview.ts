import {
  type WrappedData,
  HINT_STREAK_THRESHOLD,
  type StudentProblem,
  type EvaluationData,
  type EvaluationInput,
  type ExplanationData,
  type ExplanationInput,
  type JoinData,
  type JoinInput,
  type StudentSessionData,
} from "@/lib/contracts";
import { evaluationFixture, explanationFixture, studentSessionFixture, wrappedFixture } from "@/lib/contracts.fixtures";

import type { CallResult } from "./api";

/*
 * DEVELOPMENT ONLY. Lets the student screen run without a database or the
 * AI routes: `/student?preview=join|waiting|session|solved`. Every payload
 * comes from lib/contracts.fixtures.ts and every AI text says "(sample)".
 * lib/student/api.ts only imports this module behind NODE_ENV checks, so it
 * never reaches a production bundle as live data.
 */

export const PREVIEW_STATES = ["join", "waiting", "session", "solved", "wrapped"] as const;
export type PreviewState = (typeof PREVIEW_STATES)[number];

export function isPreviewState(value: string | null): value is PreviewState {
  return value !== null && (PREVIEW_STATES as readonly string[]).includes(value);
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/*
 * The shared fixture has 2 problems; a real session has 3 to 5. The preview
 * adds two blocks problems copied from the bank (supabase/bank/loops.json),
 * with the variable names deriveVariables() gives for their solutions.
 */
const fresh = { solved: false, wrongStreak: 0, hintsShown: 0 };
const BANK_EXTRA: StudentProblem[] = [
  {
    id: "loops-multiplication-table",
    type: "blocks",
    title: "Multiplication table",
    statement: "Given n = 7, print its multiplication table from 1 to 10 (7, 14, 21, \u2026, 70), one result per line.",
    difficulty: 1,
    position: 2,
    variables: ["n", "i"],
    progress: fresh,
    classHints: [],
    hints: [],
  },
  {
    id: "loops-factorial",
    type: "blocks",
    title: "Factorial",
    statement: "Given n = 5, compute the factorial of n (1 \u00d7 2 \u00d7 3 \u00d7 4 \u00d7 5) and print it.",
    difficulty: 2,
    position: 3,
    variables: ["n", "factorial", "i"],
    progress: fresh,
    classHints: [],
    hints: [],
  },
];

export function previewSession(state: PreviewState): StudentSessionData {
  const base = studentSessionFixture;
  if (state === "wrapped") {
    // `?step=N` picks the card (-1: the teacher is still previewing it).
    const step = Number(new URLSearchParams(window.location.search).get("step") ?? "0");
    return { ...base, session: null, wrapped: { sessionId: "sample-session", step: Number.isFinite(step) ? step : 0, revision: 1 } };
  }
  if (state === "waiting" || state === "join" || !base.session) return { ...base, session: null };
  const problems = [...base.session.problems, ...BANK_EXTRA].sort((a, b) => a.position - b.position);
  return {
    ...base,
    session: {
      ...base.session,
      problems:
        state === "solved"
          ? problems.map((p, i) => (i === 0 ? { ...p, progress: { ...p.progress, solved: true } } : p))
          : problems,
    },
  };
}

/** The sample Wrapped as a student sees it (no backstage). */
export function previewWrapped(): WrappedData {
  return { ...wrappedFixture, backstage: null };
}

/** Mirrors the messages of POST /api/join for the codes the demo uses. */
export async function previewJoin(input: JoinInput): Promise<CallResult<JoinData>> {
  await wait(500);
  if (input.joinCode !== "DEMO01") {
    return { ok: false, kind: "http", status: 404, error: "No class uses that code. Check it with your teacher." };
  }
  if (input.name.trim().toLowerCase() === "pol r.") {
    return { ok: false, kind: "http", status: 409, error: "That name is already taken in this class. Add your surname initial." };
  }
  const returning = input.name.trim().toLowerCase() === studentSessionFixture.student.name.toLowerCase();
  return {
    ok: true,
    sample: true,
    data: { student: { id: "sample-student-0", name: input.name.trim() }, class: studentSessionFixture.class, returning },
  };
}

/**
 * The evaluation fixture, applied in order to the blocks the student placed.
 * So every mark can be seen in the preview, blocks after the fixture's three
 * are "ok", and the last one of a longer program is "unnecessary" (sample).
 */
export async function sampleEvaluation(input: EvaluationInput): Promise<CallResult<EvaluationData>> {
  await wait(1600);
  const ids = [...new Set(input.lines.map((l) => l.blockId).filter((id): id is string => id !== null))];
  const fixture = evaluationFixture.blocks;
  const blocks = ids.map((blockId, i) => ({
    blockId,
    status:
      i < fixture.length ? fixture[i].status : i === ids.length - 1 && ids.length > fixture.length + 2 ? ("unnecessary" as const) : ("ok" as const),
  }));
  const streak = evaluationFixture.wrongStreak;
  return {
    ok: true,
    sample: true,
    data: { ...evaluationFixture, blocks, hint: streak >= HINT_STREAK_THRESHOLD ? evaluationFixture.hint : null },
  };
}

export async function sampleExplanation(input: ExplanationInput): Promise<CallResult<ExplanationData>> {
  await wait(1800);
  return {
    ok: true,
    sample: true,
    data: { ...explanationFixture, lines: explanationFixture.lines.filter((l) => l.index < input.explanations.length) },
  };
}
