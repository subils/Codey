"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { CodeyLogo, CodeyMark } from "@/components/brand/codey-mark";
import { JoinCode, StudentName, type StudentSessionData } from "@/lib/contracts";
import { getStudentSession, joinClass, type CallResult } from "@/lib/student/api";
import type { PreviewState } from "@/lib/student/preview";

import { WrappedAudience } from "@/components/wrapped/audience";

import { AnnouncementBanner } from "./announcement";
import { ArrowRight, Character, Offline, Retry, Spinner, avatarFor } from "./visuals";
import { Worksheet } from "./worksheet";

/*
 * /student — one route, four screens:
 *   join (class code + name) → waiting (no active session, polls every 3 s)
 *   → the worksheet (session cover + one sheet per problem).
 * Without a valid student cookie GET /api/student/session answers 401 and the
 * join screen shows. In development, `?preview=join|waiting|session|solved`
 * renders the fixtures instead of the database (lib/student/preview.ts).
 */

const WAITING_POLL_MS = 3000;
const SESSION_POLL_MS = 10000;

type View =
  | { kind: "loading" }
  | { kind: "join" }
  | { kind: "ready"; data: StudentSessionData }
  | { kind: "error"; message: string; offline: boolean };

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

export function StudentApp() {
  const [view, setView] = useState<View>({ kind: "loading" });
  const [preview, setPreview] = useState<PreviewState | null | undefined>(undefined);
  const [returning, setReturning] = useState(false);
  const [lostConnection, setLostConnection] = useState(false);
  const online = useOnline();
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  // Development preview switch, read once on the client.
  useEffect(() => {
    let state: PreviewState | null = null;
    if (process.env.NODE_ENV === "development") {
      const value = new URLSearchParams(window.location.search).get("preview");
      if (value === "join" || value === "waiting" || value === "session" || value === "solved" || value === "wrapped") state = value;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL on mount
    setPreview(state);
  }, []);

  const load = useCallback(async () => {
    let result: CallResult<StudentSessionData>;
    if (preview) {
      const { previewSession } = await import("@/lib/student/preview");
      result = viewRef.current.kind === "loading" && preview === "join"
        ? { ok: false, kind: "http", status: 401, error: "Join a class first." }
        : { ok: true, data: previewSession(preview), sample: true };
    } else {
      result = await getStudentSession();
    }

    if (result.ok) {
      setLostConnection(false);
      setView({ kind: "ready", data: result.data });
      return;
    }
    if (result.kind === "offline") {
      setLostConnection(true);
      // Keep what the student already has on screen; only a cold start fails.
      if (viewRef.current.kind === "loading") setView({ kind: "error", message: result.error, offline: true });
      return;
    }
    if (result.status === 401) {
      setView({ kind: "join" });
      return;
    }
    if (viewRef.current.kind !== "ready") setView({ kind: "error", message: result.error, offline: false });
  }, [preview]);

  useEffect(() => {
    if (preview === undefined) return;
    void load();
  }, [preview, load]);

  // Waiting: poll every 3 s. Session: every 10 s, to pick up a closed session,
  // a topic change or a hint the teacher sent to the class.
  const waiting = view.kind === "ready" && view.data.session === null;
  const inSession = view.kind === "ready" && view.data.session !== null;
  useEffect(() => {
    if (!waiting && !inSession) return;
    if (preview) return;
    const id = setInterval(() => void load(), waiting ? WAITING_POLL_MS : SESSION_POLL_MS);
    return () => clearInterval(id);
  }, [waiting, inSession, preview, load]);

  // Browsers slow down timers in a background tab (WebKit: one tick every
  // ~15 s or more), so coming back to the tab refreshes at once instead of
  // waiting for the next tick: a student who looked away still sees the
  // session start, a topic change or a teacher hint right away.
  useEffect(() => {
    if (!waiting && !inSession) return;
    if (preview) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [waiting, inSession, preview, load]);

  useEffect(() => {
    if (online && lostConnection) void load();
  }, [online, lostConnection, load]);

  const offline = !online || lostConnection;

  return (
    <>
      {view.kind === "loading" && <LoadingScreen />}
      {view.kind === "join" && (
        <JoinScreen
          preview={Boolean(preview)}
          onJoined={(isReturning) => {
            setReturning(isReturning);
            if (preview) {
              setPreview("waiting");
              return;
            }
            void load();
          }}
        />
      )}
      {view.kind === "error" && <ErrorScreen message={view.message} offline={view.offline} onRetry={() => void load()} />}
      {view.kind === "ready" && view.data.session === null && !view.data.wrapped && (
        <WaitingScreen data={view.data} returning={returning} onSwitch={() => setView({ kind: "join" })} />
      )}
      {view.kind === "ready" && view.data.session === null && view.data.wrapped && (
        <WrappedAudience pointer={view.data.wrapped} studentName={view.data.student.name} preview={Boolean(preview)} />
      )}
      {view.kind === "ready" && view.data.session !== null && (
        <Worksheet
          key={view.data.session.id}
          student={view.data.student}
          className={view.data.class.name}
          session={view.data.session}
          returning={returning}
          preview={Boolean(preview)}
          offline={offline}
        />
      )}
      {view.kind === "ready" && view.data.session !== null && (
        <AnnouncementBanner studentId={view.data.student.id} announcements={view.data.session.announcements} />
      )}
      {offline && view.kind !== "error" && <OfflineBanner />}
    </>
  );
}

// ------------------------------------------------------------------ screens

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas-app">
      <header className="flex h-[72px] items-center px-5 sm:px-8">
        <Link href="/" aria-label="Codey home" className="rounded-[10px]">
          <CodeyLogo />
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-[72px]">{children}</main>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas-app" role="status">
      <CodeyMark className="student-breathe h-9 w-auto text-ink" />
      <span className="sr-only">Loading your class…</span>
    </div>
  );
}

const CLASSMATES = [
  { shape: "stack", color: "#B48ADB", mood: "calm", rotate: -10 },
  { shape: "circle", color: "#FFC40D", mood: "attentive", rotate: 6 },
  { shape: "flower", color: "#FF6FB5", mood: "solved", rotate: -4 },
  { shape: "hexagon", color: "#19A7FF", mood: "calm", rotate: 9 },
] as const;

function JoinScreen({ onJoined, preview }: { onJoined: (returning: boolean) => void; preview: boolean }) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field: "code" | "name" | "form"; message: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsedCode = JoinCode.safeParse(code);
    if (!parsedCode.success) {
      setError({ field: "code", message: parsedCode.error.issues[0]?.message ?? "Check the class code." });
      return;
    }
    const parsedName = StudentName.safeParse(name);
    if (!parsedName.success) {
      setError({ field: "name", message: parsedName.error.issues[0]?.message ?? "Check your name." });
      return;
    }
    setBusy(true);
    setError(null);
    const input = { joinCode: parsedCode.data, name: parsedName.data };
    const result = preview ? await (await import("@/lib/student/preview")).previewJoin(input) : await joinClass(input);
    setBusy(false);
    if (result.ok) {
      onJoined(result.data.returning);
      return;
    }
    if (result.status === 404) setError({ field: "code", message: result.error });
    else if (result.status === 409) setError({ field: "name", message: result.error });
    else setError({ field: "form", message: result.error });
  }

  const fieldClass =
    "w-full rounded-[14px] border bg-surface text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-ink-faint focus:border-ink focus:shadow-[0_0_0_1px_var(--color-ink)]";

  return (
    <Frame>
      <div className="relative w-full max-w-[440px]">
        <div aria-hidden="true" className="flex justify-center gap-1 pb-0">
          {CLASSMATES.map((c, i) => (
            <Character
              key={i}
              shape={c.shape}
              color={c.color}
              mood={c.mood}
              className="student-pop size-[52px] sm:size-[60px]"
              label={undefined}
            />
          ))}
        </div>
        <form
          onSubmit={submit}
          noValidate
          className="mt-4 rounded-[24px] border border-line bg-surface p-6 shadow-soft sm:p-10"
        >
          <h1 className="text-center text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance sm:text-[34px]">
            Join your class
          </h1>
          <p className="mx-auto mt-3 max-w-[30ch] text-center text-[16px] leading-[1.5] text-ink-soft">
            Type the code your teacher shows, then your name.
          </p>

          <label htmlFor="join-code" className="mt-8 block text-[14px] font-medium">
            Class code
          </label>
          <input
            id="join-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            placeholder="ABC123"
            aria-invalid={error?.field === "code"}
            aria-describedby={error?.field === "code" ? "join-error" : undefined}
            className={`${fieldClass} mt-2 h-[64px] text-center text-[30px] font-semibold tracking-[0.28em] uppercase tabular-nums ${
              error?.field === "code" ? "border-heat-wrong" : "border-line"
            }`}
          />

          <label htmlFor="join-name" className="mt-5 block text-[14px] font-medium">
            Your name
          </label>
          <input
            id="join-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="given-name"
            maxLength={40}
            placeholder="First name and initial"
            aria-invalid={error?.field === "name"}
            aria-describedby={error?.field === "name" ? "join-error" : "join-name-help"}
            className={`${fieldClass} mt-2 h-12 px-4 text-[16px] ${error?.field === "name" ? "border-heat-wrong" : "border-line"}`}
          />
          <p id="join-name-help" className="mt-2 text-[13px] leading-[1.45] text-ink-soft">
            Use the same name every class so Codey remembers you.
          </p>

          {error && (
            <p id="join-error" role="alert" className="mt-4 rounded-[12px] bg-[#FFF0EA] px-4 py-3 text-[14px] leading-[1.45] font-medium text-[#A3330B]">
              {error.message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-ink text-[16px] font-medium text-white transition-[background-color,transform] duration-200 hover:bg-black active:scale-[0.99] disabled:cursor-wait disabled:opacity-80"
          >
            {busy ? (
              <>
                <Spinner /> Joining…
              </>
            ) : (
              <>
                Join class <ArrowRight className="size-[15px]" />
              </>
            )}
          </button>
        </form>
        {preview && <PreviewNote />}
      </div>
    </Frame>
  );
}

function WaitingScreen({
  data,
  returning,
  onSwitch,
}: {
  data: StudentSessionData;
  returning: boolean;
  onSwitch: () => void;
}) {
  const avatar = avatarFor(data.student.name);
  return (
    <Frame>
      <section aria-live="polite" className="flex max-w-[520px] flex-col items-center text-center">
        <Character shape={avatar.shape} color={avatar.color} mood="calm" className="student-breathe size-[112px]" />
        <h1 className="mt-8 text-[clamp(1.9rem,3.4vw,2.6rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-balance">
          {returning ? "Welcome back" : "You're in"}, {data.student.name}
        </h1>
        <p className="mt-4 max-w-[40ch] text-[17px] leading-[1.55] text-ink-soft text-pretty">
          Waiting for your teacher to start the session in <span className="font-medium text-ink">{data.class.name}</span>.
          Keep this page open: it moves on by itself.
        </p>
        <p className="mt-8 flex h-9 items-center gap-[10px] rounded-full border border-line bg-surface px-4 text-[14px] font-medium text-ink-soft">
          <span className="student-ping relative size-2 rounded-full bg-ink" aria-hidden="true" />
          Waiting for the session to start
        </p>
        <button
          type="button"
          onClick={onSwitch}
          className="mt-6 text-[14px] font-medium text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
        >
          Not {data.student.name}? Join with another name
        </button>
      </section>
    </Frame>
  );
}

function ErrorScreen({ message, offline, onRetry }: { message: string; offline: boolean; onRetry: () => void }) {
  return (
    <Frame>
      <section role="alert" className="flex max-w-[460px] flex-col items-center text-center">
        <Character shape="hexagon" color="#0B63F3" mood="confused" className="size-[96px]" />
        <h1 className="mt-7 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em]">
          {offline ? "No connection" : "Codey couldn't load your class"}
        </h1>
        <p className="mt-3 text-[16px] leading-[1.55] text-ink-soft">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-7 flex h-12 items-center gap-2 rounded-[14px] bg-ink px-6 text-[16px] font-medium text-white transition-colors hover:bg-black"
        >
          <Retry className="size-[15px]" /> Try again
        </button>
      </section>
    </Frame>
  );
}

function OfflineBanner() {
  return (
    <div
      role="status"
      className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-3 pr-5 pl-4 text-[14px] leading-[1.35] font-medium text-white shadow-lift"
    >
      <Offline className="size-4 flex-none" />
      You&apos;re offline. Keep working: your work stays on this laptop and gets checked when you&apos;re back.
    </div>
  );
}

export function PreviewNote() {
  return (
    <p className="mt-4 text-center text-[13px] text-ink-faint">
      Development preview: sample data from lib/contracts.fixtures.ts
    </p>
  );
}
