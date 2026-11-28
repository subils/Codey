"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";

import { Character, type Mood, type Shape } from "@/components/landing/class-characters";
import { scrollToTop } from "@/components/smooth-scroll";
import type { ApiResponse } from "@/lib/api-response";
import { API, JoinCode, StudentName, type JoinData } from "@/lib/contracts";

/*
 * The hero's "Join a class" CTA joins right here, without leaving the page:
 * the pill grows into a big input with its own button, and Codey's characters
 * pop out from behind it.
 *   1. code: the 6-character class code (checked against JoinCode);
 *   2. name: the student's name (StudentName), then POST /api/join, which sets
 *      the student cookie;
 *   3. done: a short welcome, then /student (the student screen).
 * The navbar's "Enter code" opens it too (window event JOIN_EVENT): the page
 * scrolls back to the hero first. Escape or a click outside closes it and
 * keeps what was typed.
 */

export const JOIN_EVENT = "codey:join";

/** Opens the hero join box from anywhere on the landing. */
export function openHeroJoin() {
  window.dispatchEvent(new Event(JOIN_EVENT));
}

type Step = "code" | "name" | "joining" | "done";

const OPEN_WIDTH = "min(460px, calc(100vw - 2.5rem))";
const CLOSED_HEIGHT = 46;
const OPEN_HEIGHT = 64;

/**
 * Characters around the open box, in px from its centre. Desktop: at the
 * sides, clear of the subtitle above. Phones (mx/my): a row under the hint;
 * the ones without mx stay hidden there.
 */
const FACES: {
  shape: Shape;
  color: string;
  mood: Mood;
  size: number;
  x: number;
  y: number;
  r: number;
  mx?: number;
  my?: number;
}[] = [
  { shape: "flower", color: "#FFA6D5", mood: "happy", size: 58, x: -304, y: -16, r: -12, mx: -118, my: 128 },
  { shape: "hexagon", color: "#FF9E0C", mood: "focused", size: 54, x: 302, y: -14, r: 10, mx: 118, my: 126 },
  { shape: "triangle", color: "#FFC40D", mood: "calm", size: 40, x: -262, y: 50, r: 8, mx: -40, my: 136 },
  { shape: "square", color: "#9A62C8", mood: "happy", size: 42, x: 266, y: 52, r: -10, mx: 40, my: 134 },
  { shape: "circle", color: "#19A7FF", mood: "focused", size: 34, x: -378, y: 34, r: -6 },
  { shape: "dome", color: "#0B63F3", mood: "calm", size: 34, x: 376, y: 30, r: 6 },
];

function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[16px] animate-spin">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[16px]">
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function HeroJoin() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("code");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [welcome, setWelcome] = useState("");
  const [closedWidth, setClosedWidth] = useState<number | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // The closed pill's width, measured, so the grow can be a width transition.
  useLayoutEffect(() => {
    const measure = () => labelRef.current && setClosedWidth(Math.ceil(labelRef.current.offsetWidth) + 44);
    measure();
    document.fonts?.ready.then(measure);
  }, []);

  const focusInput = useCallback((delay: number) => {
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), reducedMotion() ? 0 : delay);
  }, []);

  const openBox = useCallback(() => {
    setOpen(true);
    focusInput(320);
  }, [focusInput]);

  const close = useCallback(() => {
    setOpen((wasOpen) => {
      if (wasOpen) setError(null);
      return false;
    });
  }, []);

  // Navbar "Enter code": back to the hero, then open.
  useEffect(() => {
    const onJoin = () => scrollToTop(openBox);
    window.addEventListener(JOIN_EVENT, onJoin);
    return () => window.removeEventListener(JOIN_EVENT, onJoin);
  }, [openBox]);

  // Escape or a click outside closes (not while joining).
  useEffect(() => {
    if (!open || step === "joining" || step === "done") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open, step, close]);

  function shake() {
    if (reducedMotion()) return;
    shellRef.current?.animate(
      [{ translate: "0" }, { translate: "-9px" }, { translate: "7px" }, { translate: "-4px" }, { translate: "2px" }, { translate: "0" }],
      { duration: 420, easing: "ease-out" },
    );
  }

  function failWith(message: string, back?: "code") {
    setError(message);
    if (back) setStep(back);
    else setStep((s) => (s === "joining" ? "name" : s));
    shake();
    focusInput(0);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (step === "joining" || step === "done") return;

    if (step === "code") {
      const parsed = JoinCode.safeParse(code);
      if (!parsed.success) return failWith(parsed.error.issues[0]?.message ?? "Check the class code.");
      setError(null);
      setStep("name");
      focusInput(0);
      return;
    }

    const parsedName = StudentName.safeParse(name);
    if (!parsedName.success) return failWith(parsedName.error.issues[0]?.message ?? "Type your name.");

    setError(null);
    setStep("joining");
    try {
      const res = await fetch(API.join, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode: code, name: parsedName.data }),
      });
      const body = (await res.json().catch(() => null)) as ApiResponse<JoinData> | null;
      if (!body?.success) {
        const message = body?.error ?? "Codey could not reach the server. Try again.";
        return failWith(message, res.status === 404 ? "code" : undefined);
      }
      const first = body.data.student.name.split(" ")[0];
      setWelcome(body.data.returning ? `Welcome back, ${first}!` : `You're in, ${first}!`);
      setStep("done");
      window.setTimeout(() => router.push("/student"), reducedMotion() ? 300 : 1100);
    } catch {
      failWith("No connection. Check the Wi-Fi and try again.");
    }
  }

  const mood: Mood | null = error ? "stuck" : step === "done" ? "happy" : null;
  const isName = step !== "code";
  const busy = step === "joining" || step === "done";

  const shellStyle: CSSProperties = {
    width: open ? OPEN_WIDTH : closedWidth ?? undefined,
    height: open ? OPEN_HEIGHT : CLOSED_HEIGHT,
  };

  return (
    <div ref={rootRef} className="relative mt-[40px] flex flex-col items-center">
      <div className="flex items-center justify-center">
        <div className="relative">
          {/* characters popping out from behind the box */}
          <div aria-hidden="true" data-open={open} className="join-faces pointer-events-none absolute top-1/2 left-1/2">
            {FACES.map((f, i) => (
              <span
                key={f.shape}
                className="join-face"
                data-mobile={f.mx === undefined ? "off" : "on"}
                style={
                  {
                    "--s": `${f.size}px`,
                    "--x": `${f.x}px`,
                    "--y": `${f.y}px`,
                    "--mx": `${f.mx ?? 0}px`,
                    "--my": `${f.my ?? 0}px`,
                    "--r": `${f.r}deg`,
                    "--d": `${120 + i * 55}ms`,
                    "--f": `${2.4 + (i % 3) * 0.45}s`,
                  } as CSSProperties
                }
              >
                <Character shape={f.shape} color={f.color} mood={mood ?? f.mood} className="size-full" />
              </span>
            ))}
          </div>

          <div
            ref={shellRef}
            style={shellStyle}
            className={`relative z-10 rounded-full bg-white transition-[width,height,box-shadow] ${
              open
                ? "shadow-[0_1px_2px_rgb(20_20_30/0.06),0_24px_48px_-16px_rgb(20_20_30/0.38)] duration-[650ms] ease-[cubic-bezier(0.34,1.32,0.64,1)]"
                : "shadow-[0_1px_1px_rgb(20_20_30/0.06),0_10px_24px_-8px_rgb(20_20_30/0.32)] duration-[380ms] ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-px hover:shadow-[0_1px_1px_rgb(20_20_30/0.06),0_14px_28px_-8px_rgb(20_20_30/0.36)]"
            }`}
          >
            {/* closed: the CTA */}
            <button
              type="button"
              onClick={openBox}
              aria-expanded={open}
              aria-controls="hero-join-form"
              tabIndex={open ? -1 : 0}
              className={`absolute inset-0 flex items-center justify-center rounded-full text-[15.5px] font-medium tracking-[-0.01em] transition-[opacity,scale] ${
                open ? "pointer-events-none scale-90 opacity-0 duration-150" : "opacity-100 delay-150 duration-300"
              }`}
            >
              <span ref={labelRef} className="flex items-center gap-[8px] whitespace-nowrap">
                Join a class
                <ArrowUpRight className="size-[14px]" />
              </span>
            </button>

            {/* open: input + button */}
            <form
              id="hero-join-form"
              onSubmit={submit}
              noValidate
              inert={!open}
              className={`absolute inset-0 flex items-center gap-2 p-[6px] transition-opacity ${
                open ? "opacity-100 delay-200 duration-300" : "pointer-events-none opacity-0 duration-100"
              }`}
            >
              <label htmlFor="hero-join-input" className="sr-only">
                {isName ? "Your name" : "Class code"}
              </label>
              <input
                key={isName ? "name" : "code"}
                ref={inputRef}
                id="hero-join-input"
                value={isName ? name : code}
                onChange={(e) => {
                  setError(null);
                  if (isName) setName(e.target.value);
                  else setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
                }}
                readOnly={busy}
                placeholder={isName ? "Your name" : "Class code"}
                autoComplete={isName ? "given-name" : "off"}
                autoCapitalize={isName ? "words" : "characters"}
                spellCheck={false}
                maxLength={isName ? 40 : 6}
                aria-invalid={error ? true : undefined}
                aria-describedby="hero-join-hint"
                className={`join-step-in h-full min-w-0 flex-1 rounded-full bg-transparent pl-[20px] text-[19px] tracking-[-0.01em] text-[#16161d] outline-none placeholder:text-[#16161d]/40 ${
                  isName ? "font-medium" : "font-semibold tabular-nums tracking-[0.2em] uppercase placeholder:font-normal placeholder:tracking-[-0.01em] placeholder:normal-case"
                }`}
              />
              <button
                type="submit"
                disabled={busy}
                className={`flex h-full flex-none items-center justify-center gap-[7px] rounded-full px-[22px] text-[15.5px] font-medium tracking-[-0.01em] text-white transition-[background-color,scale] duration-300 enabled:hover:scale-[1.03] enabled:active:scale-[0.98] ${
                  step === "done" ? "bg-[#1f9d55]" : "bg-[#1d1d1d] enabled:hover:bg-black"
                }`}
              >
                {step === "joining" ? (
                  <>
                    <Spinner />
                    <span className="sr-only">Joining</span>
                  </>
                ) : step === "done" ? (
                  <>
                    <Check />
                    <span className="sr-only">Joined</span>
                  </>
                ) : (
                  <>
                    {isName ? "Join" : "Enter"}
                    <ArrowUpRight className="size-[14px]" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <Link
          href="/teacher"
          tabIndex={open ? -1 : undefined}
          aria-hidden={open || undefined}
          className={`overflow-hidden text-[15.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-[max-width,margin,opacity] duration-500 hover:opacity-65 ${
            open ? "pointer-events-none ml-0 max-w-0 opacity-0" : "ml-[32px] max-w-[10rem] opacity-100"
          }`}
        >
          I&apos;m a teacher
        </Link>
      </div>

      {/* hint / error / welcome under the box */}
      <div
        id="hero-join-hint"
        aria-live="polite"
        className={`mt-[14px] flex min-h-[30px] items-center transition-[opacity,translate] duration-300 ${
          open ? "translate-y-0 opacity-100 delay-300" : "pointer-events-none -translate-y-1 opacity-0"
        }`}
      >
        {open && (
          <p
            key={`${step}-${error ?? ""}`}
            role={error ? "alert" : undefined}
            className={`join-step-in flex h-[30px] items-center gap-[10px] rounded-full px-[14px] text-[13.5px] font-medium tracking-[-0.01em] backdrop-blur-sm ${
              error ? "bg-[#FFF0EA]/90 text-[#A3330B]" : "bg-white/75 text-[#16161d]/80"
            }`}
          >
            {error ??
              (step === "done"
                ? welcome
                : isName
                  ? (
                    <>
                      <span>
                        Class <span className="font-semibold tracking-[0.08em]">{code}</span> · Use the same name every time
                      </span>
                      {step === "name" && (
                        <button
                          type="button"
                          onClick={() => {
                            setStep("code");
                            setError(null);
                            focusInput(0);
                          }}
                          className="font-semibold text-[#16161d] underline decoration-[#16161d]/30 underline-offset-2 hover:decoration-[#16161d]"
                        >
                          Change
                        </button>
                      )}
                    </>
                  )
                  : "The 6-character code on your teacher's screen")}
          </p>
        )}
      </div>
    </div>
  );
}
