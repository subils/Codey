import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { fail } from "@/lib/api-response";
import { requireEnv } from "@/lib/env";
import { getSupabase } from "@/lib/supabase/server";
import {
  canAccessClass,
  decodeAccess,
  encodeAccess,
  isValidTeacherKey,
  teacherKeyFor,
  withClass,
  type TeacherAccess,
} from "@/lib/teacher/access";

/*
 * Login-free sessions (AGENTS.md rule 4): two httpOnly cookies signed with
 * HMAC-SHA256 (SESSION_SECRET, at least 32 characters).
 *
 * Token format: `<purpose>.<value>.<issuedAt>.<signature>`, the signature
 * covering the first three parts. The purpose label keeps a teacher token from
 * being replayed as a student token (and vice versa), and issuedAt lets the
 * server enforce expiry instead of trusting the browser's maxAge.
 * - Student: `codey_student`, purpose `s`, value = student uuid, 30 days, so
 *   the same student is recognised across sessions (memory).
 * - Teacher: `codey_teacher`, purpose `t`. Value `teacher` = admin (global
 *   TEACHER_PIN, every class, 12 hours) or `c:<id>,<id>…` = only the classes
 *   created or unlocked with their teacher key on this browser (30 days).
 *   See lib/teacher/access.ts.
 * Cookies can only be written from Route Handlers (`cookies()` is async).
 */

export const STUDENT_COOKIE = "codey_student";
export const TEACHER_COOKIE = "codey_teacher";

const STUDENT_MAX_AGE = 60 * 60 * 24 * 30;
/** Admin cookie (global PIN): 12 hours, as before. */
const ADMIN_MAX_AGE = 60 * 60 * 12;
/** Class-key cookie: a teacher's own classes, for a school term's weeks. */
const CLASS_TEACHER_MAX_AGE = 60 * 60 * 24 * 30;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Purpose = "s" | "t";

const baseOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

function secret(): string {
  const value = requireEnv("SESSION_SECRET");
  if (value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return value;
}

function hmac(data: string): Buffer {
  return createHmac("sha256", secret()).update(data).digest();
}

function equal(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Signed token for a purpose. The value must not contain dots. */
export function sign(purpose: Purpose, value: string, issuedAt = Math.floor(Date.now() / 1000)): string {
  const body = `${purpose}.${value}.${issuedAt}`;
  return `${body}.${hmac(body).toString("base64url")}`;
}

/** The value if the token is genuine, of that purpose and not expired; otherwise null. */
export function verify(token: string | undefined, purpose: Purpose, maxAgeSeconds: number): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [p, value, issued, signature] = parts;
  if (p !== purpose) return null;
  const body = `${p}.${value}.${issued}`;
  if (!equal(Buffer.from(signature), Buffer.from(hmac(body).toString("base64url")))) return null;
  const issuedAt = Number(issued);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isInteger(issuedAt) || issuedAt > now + 60 || now - issuedAt > maxAgeSeconds) return null;
  return value;
}

// ------------------------------------------------------------------ student

export async function setStudentSession(studentId: string): Promise<void> {
  (await cookies()).set(STUDENT_COOKIE, sign("s", studentId), { ...baseOptions(), maxAge: STUDENT_MAX_AGE });
}

export async function clearStudentSession(): Promise<void> {
  (await cookies()).delete(STUDENT_COOKIE);
}

/** Student id (a uuid) from a valid cookie, or null. Does not check the database. */
export async function getStudentId(): Promise<string | null> {
  const value = verify((await cookies()).get(STUDENT_COOKIE)?.value, "s", STUDENT_MAX_AGE);
  return value && UUID.test(value) ? value : null;
}

// ------------------------------------------------------------------ teacher

/**
 * Constant-time PIN check. Comparing HMAC digests (fixed length) avoids
 * leaking the PIN's length through timing.
 */
export function isValidTeacherPin(pin: string): boolean {
  return equal(hmac(`pin:${pin}`), hmac(`pin:${requireEnv("TEACHER_PIN")}`));
}

/** The teacher key of a class (`XXXX-XXXX`), derived from SESSION_SECRET. */
export function classTeacherKey(classId: string): string {
  return teacherKeyFor(secret(), classId);
}

export function isValidClassTeacherKey(classId: string, key: string): boolean {
  return isValidTeacherKey(secret(), classId, key);
}

/*
 * Brute-force brake for the PIN, class keys and class creation: per client
 * and action (best effort, per server instance — Vercel reuses warm
 * instances). After `max` attempts in WINDOW_MS the client waits.
 */
const MAX_FAILURES = 8;
const WINDOW_MS = 10 * 60 * 1000;
const attempts = new Map<string, number[]>();

function recent(key: string): number[] {
  const now = Date.now();
  const list = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  attempts.set(key, list);
  return list;
}

function record(key: string): void {
  recent(key).push(Date.now());
  if (attempts.size > 5000) attempts.clear(); // bound memory
}

export function isLoginLocked(clientKey: string): boolean {
  return recent(`login:${clientKey}`).length >= MAX_FAILURES;
}

export function recordLoginFailure(clientKey: string): void {
  record(`login:${clientKey}`);
}

export function clearLoginFailures(clientKey: string): void {
  attempts.delete(`login:${clientKey}`);
}

/** Classes one client may create per 10 minutes without the admin PIN. */
const MAX_CLASSES_PER_WINDOW = 5;

/** Counts a class creation; false if this client already created too many. */
export function allowClassCreation(clientKey: string): boolean {
  if (recent(`create:${clientKey}`).length >= MAX_CLASSES_PER_WINDOW) return false;
  record(`create:${clientKey}`);
  return true;
}

async function writeTeacherCookie(access: TeacherAccess): Promise<void> {
  const maxAge = access.kind === "admin" ? ADMIN_MAX_AGE : CLASS_TEACHER_MAX_AGE;
  (await cookies()).set(TEACHER_COOKIE, sign("t", encodeAccess(access)), { ...baseOptions(), maxAge });
}

/** Admin session (global PIN): every class. */
export async function setTeacherSession(): Promise<void> {
  await writeTeacherCookie({ kind: "admin" });
}

/** Adds a class to this browser's teacher cookie (kept as admin if it already is). */
export async function addTeacherClass(classId: string): Promise<void> {
  await writeTeacherCookie(withClass(await getTeacherAccess(), classId));
}

/** What the teacher cookie lets through, or null without a valid one. */
export async function getTeacherAccess(): Promise<TeacherAccess | null> {
  const token = (await cookies()).get(TEACHER_COOKIE)?.value;
  // Each kind is checked against its own expiry.
  const admin = verify(token, "t", ADMIN_MAX_AGE);
  if (admin && decodeAccess(admin)?.kind === "admin") return { kind: "admin" };
  const access = decodeAccess(verify(token, "t", CLASS_TEACHER_MAX_AGE));
  return access?.kind === "classes" ? access : null;
}

export async function isTeacher(): Promise<boolean> {
  return (await getTeacherAccess()) !== null;
}

/**
 * Guard for teacher routes that are not about one class (e.g. topics):
 *   const denied = await requireTeacher(); if (denied) return denied;
 */
export async function requireTeacher() {
  return (await isTeacher()) ? null : fail("Log in as a teacher to continue.", 401);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Guard for a class's routes: 401 without a teacher cookie, 404 "Unknown
 * class." if this teacher has no access to it (never says it exists).
 */
export async function requireClassAccess(classId: string) {
  const access = await getTeacherAccess();
  if (!access) return fail("Log in as a teacher to continue.", 401);
  if (!UUID_RE.test(classId) || !canAccessClass(access, classId)) return fail("Unknown class.", 404);
  return null;
}

/**
 * Guard for a session's routes: 401 without a teacher cookie, 404 "Unknown
 * session." if the session's class is not this teacher's. Admin skips the
 * lookup (the route still checks the session exists).
 */
export async function requireSessionAccess(sessionId: string) {
  const access = await getTeacherAccess();
  if (!access) return fail("Log in as a teacher to continue.", 401);
  if (!UUID_RE.test(sessionId)) return fail("Unknown session.", 404);
  if (access.kind === "admin") return null;
  const { data, error } = await getSupabase()
    .from("sessions")
    .select("class_id")
    .eq("id", sessionId)
    .maybeSingle<{ class_id: string }>();
  if (error) throw error;
  if (!data || !canAccessClass(access, data.class_id)) return fail("Unknown session.", 404);
  return null;
}

/** Whether this teacher may see a session (for pages and mixed routes). */
export async function canAccessSession(sessionId: string): Promise<boolean> {
  return (await requireSessionAccess(sessionId)) === null;
}
