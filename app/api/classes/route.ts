import { randomInt } from "node:crypto";

import { fail, ok } from "@/lib/api-response";
import {
  CreateClassInput,
  type ClassesData,
  type ClassSummary,
  type CreateClassData,
  type TopicId,
} from "@/lib/contracts";
import { clientKey, firstIssue, readJson, routeError } from "@/lib/route-errors";
import { addTeacherClass, allowClassCreation, classTeacherKey, getTeacherAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

type ClassRow = { id: string; name: string; join_code: string };
type ActiveSessionRow = { id: string; class_id: string; topic_id: TopicId; created_at: string };
type WrappedRow = { session_id: string; closed_at: string; sessions: { class_id: string } | null };

/** The teacher can reopen a Wrapped up to a day after closing the session. */
const WRAPPED_REOPEN_MS = 24 * 60 * 60 * 1000;

/** No 0/O or 1/I: the code is read aloud and copied from a projector. */
const JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const JOIN_CODE_LENGTH = 6;
const MAX_JOIN_CODE_ATTEMPTS = 5;
/** Class seeded for the smoke test (scripts/build-seed.ts). */
const TEST_CLASS_CODE = "SMOKE1";

function newJoinCode(): string {
  let code = "";
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) {
    code += JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)];
  }
  return code;
}

/**
 * GET /api/classes
 * The classes this teacher can open (admin PIN: every class; otherwise the
 * ones created or unlocked with their key on this browser), each with its
 * student count, its active session, if any, so the teacher can pick a class
 * or reopen a running session (e.g. DEMO01), its latest Wrapped of the last
 * day, so it can be reopened, and its teacher key.
 */
export async function GET() {
  try {
    const access = await getTeacherAccess();
    if (!access) return fail("Log in as a teacher to continue.", 401);
    // null = every class (admin).
    const only = access.kind === "admin" ? null : access.classIds;

    const db = getSupabase();
    let classQuery = db.from("classes").select("id, name, join_code");
    let studentQuery = db.from("students").select("class_id");
    if (only) {
      classQuery = classQuery.in("id", only);
      studentQuery = studentQuery.in("class_id", only);
    }
    // Four queries in parallel, whatever the number of classes or students.
    const [classes, students, sessions, wrapped] = await Promise.all([
      classQuery.order("created_at", { ascending: false }).returns<ClassRow[]>(),
      studentQuery.returns<{ class_id: string }[]>(),
      db
        .from("sessions")
        .select("id, class_id, topic_id, created_at")
        .eq("status", "active")
        .returns<ActiveSessionRow[]>(),
      db
        .from("session_wrapped")
        .select("session_id, closed_at, sessions(class_id)")
        .gte("closed_at", new Date(Date.now() - WRAPPED_REOPEN_MS).toISOString())
        .order("closed_at", { ascending: false })
        .returns<WrappedRow[]>(),
    ]);
    if (classes.error) throw classes.error;
    if (students.error) throw students.error;
    if (sessions.error) throw sessions.error;
    if (wrapped.error) throw wrapped.error;

    const studentCount = new Map<string, number>();
    for (const { class_id } of students.data) {
      studentCount.set(class_id, (studentCount.get(class_id) ?? 0) + 1);
    }
    // At most one active session per class (unique index in the schema).
    const activeSession = new Map(sessions.data.map((session) => [session.class_id, session]));
    // Newest first: the first one seen per class is its latest Wrapped.
    const lastWrapped = new Map<string, WrappedRow>();
    for (const row of wrapped.data) {
      const classId = row.sessions?.class_id;
      if (classId && !lastWrapped.has(classId)) lastWrapped.set(classId, row);
    }

    // The automated-test class (npm run smoke) goes last, so the dashboard
    // never opens on it by default during a demo.
    const ordered = [...classes.data].sort(
      (a, b) => Number(a.join_code === TEST_CLASS_CODE) - Number(b.join_code === TEST_CLASS_CODE),
    );

    return ok<ClassesData>(
      ordered.map((cls): ClassSummary => {
        const session = activeSession.get(cls.id);
        return {
          id: cls.id,
          name: cls.name,
          joinCode: cls.join_code,
          teacherKey: classTeacherKey(cls.id),
          studentCount: studentCount.get(cls.id) ?? 0,
          activeSession: session
            ? { id: session.id, topicId: session.topic_id, createdAt: session.created_at }
            : null,
          lastWrapped: lastWrapped.has(cls.id)
            ? { sessionId: lastWrapped.get(cls.id)!.session_id, closedAt: lastWrapped.get(cls.id)!.closed_at }
            : null,
        };
      }),
    );
  } catch (error) {
    return routeError(error, "classes");
  }
}

/**
 * POST /api/classes { name }
 * Open to anyone, no PIN: creates a class with a fresh 6-character join code
 * (on the rare collision with an existing code it retries with a new one),
 * adds it to this browser's teacher cookie and returns its teacher key, so a
 * new teacher can start alone. Without the admin PIN, a few classes per
 * client every 10 minutes.
 */
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    if (body === null) return fail("Send the class name as JSON.", 400);

    const parsed = CreateClassInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);

    const access = await getTeacherAccess();
    if (access?.kind !== "admin" && !allowClassCreation(clientKey(request))) {
      return fail("Too many new classes from here. Wait a few minutes and try again.", 429);
    }

    const db = getSupabase();
    for (let attempt = 0; attempt < MAX_JOIN_CODE_ATTEMPTS; attempt++) {
      const { data, error } = await db
        .from("classes")
        .insert({ name: parsed.data.name, join_code: newJoinCode() })
        .select("id, name, join_code")
        .single<ClassRow>();
      if (error?.code === "23505") continue; // join_code already taken
      if (error) throw error;

      await addTeacherClass(data.id);
      return ok<CreateClassData>(
        {
          id: data.id,
          name: data.name,
          joinCode: data.join_code,
          teacherKey: classTeacherKey(data.id),
          studentCount: 0,
          activeSession: null,
          lastWrapped: null,
        },
        201,
      );
    }
    throw new Error(`No free join code after ${MAX_JOIN_CODE_ATTEMPTS} attempts`);
  } catch (error) {
    return routeError(error, "classes");
  }
}
