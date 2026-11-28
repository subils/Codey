import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { fail } from "@/lib/api-response";
import { requireEnv } from "@/lib/env";

/*
 * Login-free sessions (AGENTS.md rule 4): two httpOnly cookies, signed with
 * HMAC-SHA256 (SESSION_SECRET) so they cannot be forged or edited.
 * - Student: `codey_student` = signed student id. 30 days, so the same
 *   student is recognised across sessions (memory).
 * - Teacher: `codey_teacher` = signed marker. 12 hours. Granted by TEACHER_PIN.
 * Cookies can only be written from Route Handlers (`cookies()` is async).
 */

export const STUDENT_COOKIE = "codey_student";
export const TEACHER_COOKIE = "codey_teacher";

const STUDENT_MAX_AGE = 60 * 60 * 24 * 30;
const TEACHER_MAX_AGE = 60 * 60 * 12;
const TEACHER_MARKER = "teacher";

const baseOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

function signature(value: string): string {
  return createHmac("sha256", requireEnv("SESSION_SECRET")).update(value).digest("base64url");
}

/** `value.signature`. The value itself must not contain dots. */
export function sign(value: string): string {
  return `${value}.${signature(value)}`;
}

/** Returns the value if the signature is valid, otherwise null. */
export function verify(signed: string | undefined): string | null {
  if (!signed) return null;
  const dot = signed.lastIndexOf(".");
  if (dot <= 0) return null;
  const value = signed.slice(0, dot);
  const given = Buffer.from(signed.slice(dot + 1));
  const expected = Buffer.from(signature(value));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return value;
}

// ------------------------------------------------------------------ student

export async function setStudentSession(studentId: string): Promise<void> {
  (await cookies()).set(STUDENT_COOKIE, sign(studentId), { ...baseOptions(), maxAge: STUDENT_MAX_AGE });
}

export async function clearStudentSession(): Promise<void> {
  (await cookies()).delete(STUDENT_COOKIE);
}

/** Student id from a valid cookie, or null. Does not check the database. */
export async function getStudentId(): Promise<string | null> {
  return verify((await cookies()).get(STUDENT_COOKIE)?.value);
}

// ------------------------------------------------------------------ teacher

/** Constant-time PIN check against TEACHER_PIN. */
export function isValidTeacherPin(pin: string): boolean {
  const given = Buffer.from(pin);
  const expected = Buffer.from(requireEnv("TEACHER_PIN"));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function setTeacherSession(): Promise<void> {
  (await cookies()).set(TEACHER_COOKIE, sign(TEACHER_MARKER), { ...baseOptions(), maxAge: TEACHER_MAX_AGE });
}

export async function isTeacher(): Promise<boolean> {
  return verify((await cookies()).get(TEACHER_COOKIE)?.value) === TEACHER_MARKER;
}

/**
 * Guard for teacher routes:
 *   const denied = await requireTeacher(); if (denied) return denied;
 */
export async function requireTeacher() {
  return (await isTeacher()) ? null : fail("Log in as a teacher to continue.", 401);
}
