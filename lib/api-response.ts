import { NextResponse } from "next/server";

/** Shape of EVERY API response in the project. */
export type ApiResponse<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string };

const NO_STORE = { "Cache-Control": "no-store" } as const;

export function ok<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    { success: true, data, error: null },
    { status, headers: NO_STORE },
  );
}

/**
 * `error` is shown to the user: keep it clear, in English, and without
 * internal details (stack traces, SQL, keys). Log details with console.error.
 */
export function fail(
  error: string,
  status = 400,
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    { success: false, data: null, error },
    { status, headers: NO_STORE },
  );
}
