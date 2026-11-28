import "server-only";

import type { BankProblem, ClassMisconception, SelectionInput } from "@/lib/ai/problem-selection";
import type { ProblemPickOutput, ProblemType, SessionStatus, SessionSummary, Topic, TopicId } from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase/server";

/*
 * Shared by the teacher session routes (POST /api/sessions, the topic
 * switch and the class hints): load what the AI needs to pick problems,
 * store its picks and read a session back as the contract's SessionSummary.
 * Queries only; the AI call itself is selectProblems() (lib/ai).
 */

type ClassRow = { id: string; name: string; join_code: string };
type BankRow = {
  id: string;
  type: ProblemType;
  title: string;
  statement: string;
  difficulty: number;
  target_misconceptions: string[];
};
type SummaryRow = {
  id: string;
  status: SessionStatus;
  created_at: string;
  classes: ClassRow | null;
  topics: Topic | null;
  session_problems: {
    position: number;
    problems: { id: string; type: ProblemType; title: string; topic_id: TopicId } | null;
  }[];
};

export async function loadClass(classId: string): Promise<ClassRow | null> {
  const { data, error } = await getSupabase()
    .from("classes")
    .select("id, name, join_code")
    .eq("id", classId)
    .maybeSingle<ClassRow>();
  if (error) throw error;
  return data;
}

export async function loadTopic(topicId: TopicId): Promise<Topic | null> {
  const { data, error } = await getSupabase()
    .from("topics")
    .select("id, name, position")
    .eq("id", topicId)
    .maybeSingle<Topic>();
  if (error) throw error;
  return data;
}

/** Id of the class's active session, or null. */
export async function findActiveSessionId(classId: string): Promise<string | null> {
  const { data, error } = await getSupabase()
    .from("sessions")
    .select("id")
    .eq("class_id", classId)
    .eq("status", "active")
    .maybeSingle<{ id: string }>();
  if (error) throw error;
  return data?.id ?? null;
}

/**
 * Everything selectProblems() needs for one class and topic: the topic's bank
 * (no solutions), the class size, the topic's misconceptions with how many
 * students still have each one in memory, and the problems of this topic the
 * class already did. `alsoUsed` adds ids not yet stored (e.g. the problems of
 * the session being switched).
 */
export async function loadSelectionInput(
  classId: string,
  topic: Topic,
  alsoUsed: readonly string[] = [],
): Promise<SelectionInput> {
  const db = getSupabase();
  const [bankRes, studentsRes, catalogRes, usedRes] = await Promise.all([
    db
      .from("problems")
      .select("id, type, title, statement, difficulty, target_misconceptions")
      .eq("topic_id", topic.id)
      .order("position")
      .returns<BankRow[]>(),
    db.from("students").select("id").eq("class_id", classId).returns<{ id: string }[]>(),
    db
      .from("misconceptions")
      .select("code, concept, description")
      .eq("topic_id", topic.id)
      .returns<{ code: string; concept: string; description: string }[]>(),
    db
      .from("session_problems")
      .select("problem_id, sessions!inner(class_id), problems!inner(topic_id)")
      .eq("sessions.class_id", classId)
      .eq("problems.topic_id", topic.id)
      .returns<{ problem_id: string }[]>(),
  ]);
  for (const res of [bankRes, studentsRes, catalogRes, usedRes]) if (res.error) throw res.error;

  const studentIds = (studentsRes.data ?? []).map((s) => s.id);
  const memoryCount = new Map<string, number>();
  if (studentIds.length > 0) {
    const { data, error } = await db
      .from("student_misconceptions")
      .select("misconception_code")
      .in("student_id", studentIds)
      .eq("resolved", false)
      .returns<{ misconception_code: string }[]>();
    if (error) throw error;
    for (const { misconception_code } of data) {
      memoryCount.set(misconception_code, (memoryCount.get(misconception_code) ?? 0) + 1);
    }
  }

  const problems: BankProblem[] = (bankRes.data ?? []).map((p) => ({
    id: p.id,
    type: p.type,
    title: p.title,
    statement: p.statement,
    difficulty: p.difficulty,
    targetMisconceptions: p.target_misconceptions,
  }));
  const misconceptions: ClassMisconception[] = (catalogRes.data ?? []).map((m) => ({
    ...m,
    studentCount: memoryCount.get(m.code) ?? 0,
  }));
  const previouslyUsed = [...new Set([...(usedRes.data ?? []).map((r) => r.problem_id), ...alsoUsed])];

  return { topicName: topic.name, problems, classSize: studentIds.length, misconceptions, previouslyUsed };
}

/** Stores the AI's picks in order, positions starting at `firstPosition` (1-based, like the seed). */
export async function storeSessionProblems(
  sessionId: string,
  picks: ProblemPickOutput["problems"],
  firstPosition = 1,
): Promise<void> {
  const { error } = await getSupabase()
    .from("session_problems")
    .insert(
      picks.map((pick, i) => ({
        session_id: sessionId,
        problem_id: pick.problemId,
        position: firstPosition + i,
        reason: pick.reason,
      })),
    );
  if (error) throw error;
}

/** The session as the contract's SessionSummary, or null if it does not exist. */
export async function loadSessionSummary(sessionId: string): Promise<SessionSummary | null> {
  const { data, error } = await getSupabase()
    .from("sessions")
    .select(
      "id, status, created_at, classes(id, name, join_code), topics(id, name, position), session_problems(position, problems(id, type, title, topic_id))",
    )
    .eq("id", sessionId)
    .maybeSingle<SummaryRow>();
  if (error) throw error;
  if (!data || !data.classes || !data.topics) return null;

  return {
    id: data.id,
    status: data.status,
    createdAt: data.created_at,
    topic: data.topics,
    class: { id: data.classes.id, name: data.classes.name, joinCode: data.classes.join_code },
    problems: [...data.session_problems]
      .sort((a, b) => a.position - b.position)
      .flatMap(({ position, problems: p }) =>
        p ? [{ id: p.id, type: p.type, title: p.title, position, topicId: p.topic_id }] : [],
      ),
  };
}

export type SessionState = {
  id: string;
  status: SessionStatus;
  classId: string;
  topicId: TopicId;
  /** Problems already in the session, any topic. Positions start at 1. */
  problems: { problemId: string; topicId: TopicId; position: number }[];
};

/**
 * A session with the problems it already has (topic switch, class hints).
 * Null if it does not exist.
 */
export async function loadSessionState(sessionId: string): Promise<SessionState | null> {
  const { data, error } = await getSupabase()
    .from("sessions")
    .select("id, status, class_id, topic_id, session_problems(problem_id, position, problems(topic_id))")
    .eq("id", sessionId)
    .maybeSingle<{
      id: string;
      status: SessionStatus;
      class_id: string;
      topic_id: TopicId;
      session_problems: { problem_id: string; position: number; problems: { topic_id: TopicId } | null }[];
    }>();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    status: data.status,
    classId: data.class_id,
    topicId: data.topic_id,
    problems: data.session_problems.flatMap((p) =>
      p.problems ? [{ problemId: p.problem_id, topicId: p.problems.topic_id, position: p.position }] : [],
    ),
  };
}

/** Title, type and topic of bank problems by id (names the AI's suggested exercises). */
export async function loadExerciseInfo(
  problemIds: readonly string[],
): Promise<Record<string, { title: string; type: ProblemType; topicId: TopicId }>> {
  if (problemIds.length === 0) return {};
  const { data, error } = await getSupabase()
    .from("problems")
    .select("id, title, type, topic_id")
    .in("id", [...problemIds])
    .returns<{ id: string; title: string; type: ProblemType; topic_id: TopicId }[]>();
  if (error) throw error;
  return Object.fromEntries(data.map((p) => [p.id, { title: p.title, type: p.type, topicId: p.topic_id }]));
}
