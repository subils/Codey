import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { fail } from "@/lib/api-response";
import { requireEnv } from "@/lib/env";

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
 * - Teacher: `codey_teacher`, purpose `t`, value `teacher`, 12 hours.
 * Cookies can only be written from Route Handlers (`cookies()` is async).
 */

export const STUDENT_COOKIE = "codey_student";
export const TEACHER_COOKIE = "codey_teacher";

const STUDENT_MAX_AGE = 60 * 60 * 24 * 30;
const TEACHER_MAX_AGE = 60 * 60 * 12;
const TEACHER_VALUE = "teacher";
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

/*
 * Brute-force brake for the PIN: per client (best effort, per server
 * instance — Vercel reuses warm instances). After MAX_FAILURES failed tries
 * in WINDOW_MS the client is locked out until the window passes.
 */
const MAX_FAILURES = 8;
const WINDOW_MS = 10 * 60 * 1000;
const failures = new Map<string, number[]>();

function recent(key: string): number[] {
  const now = Date.now();
  const list = (failures.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  failures.set(key, list);
  return list;
}

export function isLoginLocked(clientKey: string): boolean {
  return recent(clientKey).length >= MAX_FAILURES;
}

export function recordLoginFailure(clientKey: string): void {
  recent(clientKey).push(Date.now());
  if (failures.size > 5000) failures.clear(); // bound memory
}

export function clearLoginFailures(clientKey: string): void {
  failures.delete(clientKey);
}

export async function setTeacherSession(): Promise<void> {
  (await cookies()).set(TEACHER_COOKIE, sign("t", TEACHER_VALUE), { ...baseOptions(), maxAge: TEACHER_MAX_AGE });
}

export async function isTeacher(): Promise<boolean> {
  return verify((await cookies()).get(TEACHER_COOKIE)?.value, "t", TEACHER_MAX_AGE) === TEACHER_VALUE;
}

/**
 * Guard for teacher routes:
 *   const denied = await requireTeacher(); if (denied) return denied;
 */
export async function requireTeacher() {
  return (await isTeacher()) ? null : fail("Log in as a teacher to continue.", 401);
}
