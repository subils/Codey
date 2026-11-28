"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { CodeyLogo } from "@/components/brand/codey-mark";
import { Character, ChevronLeft, ChevronRight, Spinner } from "@/components/student/visuals";
import type { WrappedCard, WrappedCardKind, WrappedData } from "@/lib/contracts";
import { errorMessage, isAbort } from "@/lib/teacher/api-client";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";

import { FIELDS, fieldOf, nameOf } from "./cards";
import { WrappedDeck } from "./deck";
import { downloadGroupPhoto } from "./photo";

/*
 * The teacher's side of Codey Wrapped (/teacher/wrapped/[sessionId]):
 *   backstage (step -1): check what the AI wrote, swap or skip the blooper,
 *   hide every name, then "Start the Wrapped" (students see a waiting card);
 *   presenter: full-screen cards, advanced with a click or the keyboard like
 *   slides; every step is saved so the students' screens follow.
 */

const CARD_LABEL: Record<WrappedCardKind, string> = {
  intro: "Intro",
  numbers: "The class in absurd numbers",
  kryptonite: "Your kryptonite",
  blooper: "Blooper of the day",
  telepathy: "Telepathy",
  awards: "The awards",
  titles: "The titles wall",
  superpower: "Your superpower",
  photo: "Group photo",
};

const SKIPPED_BECAUSE: Partial<Record<WrappedCardKind, string>> = {
  kryptonite: "No mistake was shared by two students.",
  blooper: "Left out: no wrong program is safe to show, or you skipped it.",
  telepathy: "No two students built the same wrong program.",
  awards: "Nobody solved a problem yet.",
  superpower: "Not enough answers to tell.",
};

const ORDER: WrappedCardKind[] = ["intro", "numbers", "kryptonite", "blooper", "telepathy", "awards", "titles", "superpower", "photo"];

const number = new Intl.NumberFormat("en-GB");

function summary(card: WrappedCard): string {
  switch (card.kind) {
    case "intro":
      return `${card.people.length} students on stage`;
    case "numbers":
      return `${number.format(card.blocks)} blocks · ${card.minutes} min · ${number.format(card.attempts)} checks`;
    case "kryptonite":
      return `${card.concept}: ${card.studentCount} of ${card.participants} students`;
    case "blooper":
      return `Anonymous · ${card.problemTitle}`;
    case "telepathy":
      return `${nameOf(card.pair[0], "Someone")} & ${nameOf(card.pair[1], "someone")} · ${card.problemTitle}`;
    case "awards":
      return card.awards.map((a) => nameOf(a.person, "A classmate")).join(", ");
    case "titles":
      return `${card.entries.length} titles, one each`;
    case "superpower":
      return `${card.accuracyPct}% right`;
    case "photo":
      return "Everyone together, downloadable";
  }
}

export function WrappedPresenter({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { actions } = useTeacherData();
  const [data, setData] = useState<WrappedData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState(-1);
  const [busy, setBusy] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    actions
      .getWrapped(sessionId, controller.signal)
      .then((wrapped) => {
        setData(wrapped);
        setLoadError(null);
        // Reopened in the middle of the show: carry on where it was.
        setStep(wrapped.control.finished ? -1 : Math.min(wrapped.control.step, wrapped.cards.length - 1));
      })
      .catch((error: unknown) => {
        if (!isAbort(error) && !controller.signal.aborted) setLoadError(errorMessage(error));
      });
    return () => controller.abort();
    // `actions` changes identity on every poll of the provider; load once per session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, attempt]);

  const saveStep = useCallback(
    async (next: number, finished = false) => {
      try {
        await actions.stepWrapped(sessionId, { step: next, finished });
        setSaveError(null);
        return true;
      } catch (error) {
        setSaveError(errorMessage(error));
        return false;
      }
    },
    [actions, sessionId],
  );

  const go = useCallback(
    (next: number) => {
      if (!data) return;
      const clamped = Math.max(0, Math.min(next, data.cards.length - 1));
      setStep(clamped);
      void saveStep(clamped);
    },
    [data, saveStep],
  );

  const finish = useCallback(async () => {
    setBusy("finish");
    await saveStep(Math.max(step, 0), true);
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    router.push("/teacher/students");
  }, [router, saveStep, step]);

  const update = useCallback(
    async (input: { hideNames?: boolean; blooperChoice?: number }, label: string) => {
      setBusy(label);
      try {
        const wrapped = await actions.updateWrapped(sessionId, input);
        setData(wrapped);
        setSaveError(null);
      } catch (error) {
        setSaveError(errorMessage(error));
      } finally {
        setBusy(null);
      }
    },
    [actions, sessionId],
  );

  if (loadError) return <LoadFailed message={loadError} onRetry={() => { setLoadError(null); setAttempt((a) => a + 1); }} />;
  if (!data) return <Writing />;

  if (step < 0) {
    return (
      <Backstage
        data={data}
        busy={busy}
        error={saveError}
        onUpdate={update}
        onStart={async () => {
          setBusy("start");
          const saved = await saveStep(0);
          setBusy(null);
          if (!saved) return;
          setStep(0);
          document.documentElement.requestFullscreen?.().catch(() => {});
        }}
        onSkip={finish}
      />
    );
  }

  return (
    <Show
      data={data}
      step={step}
      onGo={go}
      onFinish={finish}
      finishing={busy === "finish"}
      hiding={busy === "names"}
      error={saveError}
      onToggleNames={() => void update({ hideNames: !data.control.hideNames }, "names")}
    />
  );
}

// ------------------------------------------------------------------ the show

function Show({
  data,
  step,
  onGo,
  onFinish,
  finishing,
  hiding,
  error,
  onToggleNames,
}: {
  data: WrappedData;
  step: number;
  onGo: (step: number) => void;
  onFinish: () => void;
  finishing: boolean;
  hiding: boolean;
  error: string | null;
  onToggleNames: () => void;
}) {
  const last = step >= data.cards.length - 1;
  const card = data.cards[step];
  const [saving, setSaving] = useState(false);
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // Space and Enter keep their native meaning on a focused control.
      const onControl = event.target instanceof Element && event.target.closest("button, a, input, textarea") !== null;
      if (onControl && (event.key === " " || event.key === "Enter")) return;
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(event.key)) {
        event.preventDefault();
        if (stepRef.current < data.cards.length - 1) onGo(stepRef.current + 1);
      } else if (["ArrowLeft", "PageUp"].includes(event.key)) {
        event.preventDefault();
        onGo(stepRef.current - 1);
      } else if (event.key === "f" || event.key === "F") {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        else void document.documentElement.requestFullscreen?.().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data.cards.length, onGo]);

  const pill =
    "inline-flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-[background-color,opacity,transform] duration-160 ease-calm active:scale-[0.97] disabled:opacity-40";

  return (
    <WrappedDeck
      data={data}
      step={step}
      footer={
        <nav
          aria-label="Wrapped controls"
          className="absolute bottom-[clamp(16px,3vh,28px)] left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[var(--w-ink)] p-1.5 text-[var(--w-field)] shadow-[0_2px_4px_rgb(22_22_22/0.1),0_24px_48px_-16px_rgb(22_22_22/0.4)] transition-[background-color,color] duration-500"
        >
          <button type="button" onClick={() => onGo(step - 1)} disabled={step === 0} className={`${pill} hover:bg-[var(--w-field)]/12`} aria-label="Previous card">
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[64px] text-center text-[13px] font-semibold tabular-nums" aria-live="polite">
            {step + 1} / {data.cards.length}
          </span>
          {last ? (
            <button type="button" onClick={onFinish} disabled={finishing} className={`${pill} bg-[var(--w-field)] text-[var(--w-ink)]`}>
              {finishing ? <Spinner /> : null} Finish
            </button>
          ) : (
            <button type="button" onClick={() => onGo(step + 1)} className={`${pill} bg-[var(--w-field)] text-[var(--w-ink)]`}>
              Next <ChevronRight className="size-4" />
            </button>
          )}
          <span className="mx-1 h-6 w-px bg-[var(--w-field)]/25" aria-hidden="true" />
          <button
            type="button"
            role="switch"
            aria-checked={data.control.hideNames}
            onClick={onToggleNames}
            disabled={hiding}
            className={`${pill} hover:bg-[var(--w-field)]/12`}
          >
            <span className={`relative h-5 w-9 rounded-full transition-colors duration-200 ${data.control.hideNames ? "bg-[var(--w-field)]" : "bg-[var(--w-field)]/30"}`} aria-hidden="true">
              <span className={`absolute top-0.5 size-4 rounded-full bg-[var(--w-ink)] transition-[left] duration-200 ease-calm ${data.control.hideNames ? "left-[18px]" : "left-0.5"}`} />
            </span>
            Hide names
          </button>
          {card?.kind === "photo" && (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                const layer = document.querySelector(".w-stage section.w-layer:last-of-type") ?? document;
                await downloadGroupPhoto(card, layer).catch((e) => console.error("[wrapped] photo:", e));
                setSaving(false);
              }}
              className={`${pill} hover:bg-[var(--w-field)]/12`}
            >
              {saving ? <Spinner /> : null} Save photo
            </button>
          )}
          {!last && (
            <button type="button" onClick={onFinish} disabled={finishing} className={`${pill} hover:bg-[var(--w-field)]/12`}>
              End
            </button>
          )}
          {error && (
            <span role="alert" className="absolute -top-10 left-1/2 w-max max-w-[80vw] -translate-x-1/2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-ink shadow-lift">
              {error} Students may be one card behind.
            </span>
          )}
        </nav>
      }
    />
  );
}

// ------------------------------------------------------------------ backstage

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-ground text-ink">
      <header className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Link href="/teacher/students" aria-label="Back to the dashboard" className="rounded-[10px]">
          <CodeyLogo />
        </Link>
        <Link
          href="/teacher/students"
          className="text-[14px] font-semibold text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
        >
          Back to the dashboard
        </Link>
      </header>
      <main className="mx-auto max-w-[1200px] px-5 pb-20 sm:px-8">{children}</main>
    </div>
  );
}

const CAST = [
  { shape: "stack", color: "#B48ADB", r: -8 },
  { shape: "circle", color: "#FFC40D", r: 6 },
  { shape: "flower", color: "#FF6FB5", r: -3 },
  { shape: "hexagon", color: "#19A7FF", r: 9 },
  { shape: "squircle", color: "#9A62C8", r: -6 },
] as const;

function Writing() {
  return (
    <Frame>
      <section role="status" className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <div className="flex gap-2" aria-hidden="true">
          {CAST.map((c, i) => (
            <span key={i} className="w-breathe block" style={{ "--d": i * 240, "--r": `${c.r}deg` } as CSSProperties}>
              <Character shape={c.shape} color={c.color} mood={i === 2 ? "attentive" : "calm"} className="size-[64px]" />
            </span>
          ))}
        </div>
        <h1 className="mt-8 text-[clamp(28px,3.4vw,44px)] leading-[1.08] font-[620] tracking-[-0.035em]">Codey is wrapping up your class</h1>
        <p className="mt-3 max-w-[44ch] text-[16px] leading-[1.55] text-ink-soft">
          Counting every block and writing a title for each student. The numbers are real; the AI only writes the words.
        </p>
      </section>
    </Frame>
  );
}

function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Frame>
      <section role="alert" className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <Character shape="hexagon" color="#0B63F3" mood="confused" className="size-[88px]" />
        <h1 className="mt-7 text-[28px] leading-[1.15] font-[620] tracking-[-0.03em]">The Wrapped could not open</h1>
        <p className="mt-3 max-w-[44ch] text-[16px] leading-[1.55] text-ink-soft">{message}</p>
        <button type="button" onClick={onRetry} className="mt-7 inline-flex h-12 items-center rounded-button bg-ink px-6 text-[15px] font-semibold text-white transition-colors hover:bg-black">
          Try again
        </button>
      </section>
    </Frame>
  );
}

function Backstage({
  data,
  busy,
  error,
  onUpdate,
  onStart,
  onSkip,
}: {
  data: WrappedData;
  busy: string | null;
  error: string | null;
  onUpdate: (input: { hideNames?: boolean; blooperChoice?: number }, label: string) => void;
  onStart: () => void;
  onSkip: () => void;
}) {
  const bloopers = data.backstage?.bloopers ?? [];
  const choice = data.backstage?.blooperChoice ?? -1;
  const present = new Map(data.cards.map((c) => [c.kind, c]));
  const titles = data.cards.find((c) => c.kind === "titles");
  const texts = data.cards.flatMap((c) => {
    if (c.kind === "kryptonite") return [{ label: "Kryptonite", text: `${c.headline} — ${c.line}`, generic: c.generic }];
    if (c.kind === "telepathy") return [{ label: "Telepathy", text: c.quip, generic: c.generic }];
    if (c.kind === "superpower") return [{ label: "Superpower", text: c.line, generic: c.generic }];
    if (c.kind === "numbers") return [{ label: "Numbers", text: c.quip, generic: c.generic }];
    return [];
  });

  return (
    <Frame>
      <section className="grid gap-8 pt-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <h1 className="text-[clamp(34px,4.4vw,60px)] leading-[1] font-[620] tracking-[-0.045em] text-balance">Your class Wrapped is ready</h1>
          <p className="mt-4 max-w-[56ch] text-[17px] leading-[1.55] text-ink-soft text-pretty">
            {data.className} · {data.cards.length} cards. Check it here first: students see a waiting screen until you start, then
            follow your clicks.
            {data.simulated ? " This class is simulated." : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-12 cursor-pointer items-center gap-3 rounded-full border border-line bg-surface px-4 text-[14px] font-semibold">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={data.control.hideNames}
              disabled={busy === "names"}
              onChange={() => onUpdate({ hideNames: !data.control.hideNames }, "names")}
            />
            <span className="relative h-6 w-10 rounded-full bg-line transition-colors duration-200 peer-checked:bg-ink peer-focus-visible:ring-[3px] peer-focus-visible:ring-ink/25" aria-hidden="true">
              <span className={`absolute top-1 size-4 rounded-full bg-white shadow-soft transition-[left] duration-200 ease-calm ${data.control.hideNames ? "left-5" : "left-1"}`} />
            </span>
            Hide every name
          </label>
          <button
            type="button"
            onClick={onStart}
            disabled={busy === "start"}
            className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-button bg-ink px-6 text-[16px] font-semibold text-white transition-[background-color,transform] duration-160 ease-calm hover:bg-black active:scale-[0.98] disabled:bg-ink-faint"
          >
            {busy === "start" ? <Spinner /> : null} Start the Wrapped <ChevronRight className="size-4" />
          </button>
        </div>
      </section>
      {error && (
        <p role="alert" className="mt-5 rounded-[12px] bg-[#FFF0EA] px-4 py-3 text-[14px] font-medium text-[#A3330B]">
          {error}
        </p>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section aria-labelledby="order" className="rounded-[24px] border border-line bg-surface p-6 shadow-soft">
          <h2 id="order" className="text-[18px] font-semibold tracking-[-0.01em]">The running order</h2>
          <ol className="mt-4 space-y-1">
            {ORDER.map((kind) => {
              const card = present.get(kind);
              const field = card ? fieldOf(card) : FIELDS[kind === "superpower" ? "photo" : kind];
              return (
                <li key={kind} className={`flex items-center gap-3 rounded-[14px] px-2 py-2 ${card ? "" : "opacity-55"}`}>
                  <span
                    className={`size-8 shrink-0 rounded-[10px] border ${card ? "border-black/10" : "border-dashed border-line bg-surface-sunk"}`}
                    style={card ? { background: field.field } : undefined}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold">{CARD_LABEL[kind]}</span>
                    <span className="block truncate text-[13px] text-ink-soft">{card ? summary(card) : `Skipped. ${SKIPPED_BECAUSE[kind] ?? ""}`}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="space-y-6">
          {bloopers.length > 0 && (
            <section aria-labelledby="blooper" className="rounded-[24px] border border-line bg-surface p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="blooper" className="text-[18px] font-semibold tracking-[-0.01em]">Blooper of the day</h2>
                <div className="flex gap-2">
                  {choice >= 0 && bloopers.length > 1 && (
                    <button
                      type="button"
                      disabled={busy === "blooper"}
                      onClick={() => onUpdate({ blooperChoice: (choice + 1) % bloopers.length }, "blooper")}
                      className="inline-flex h-9 items-center rounded-full border border-line px-4 text-[13px] font-semibold transition-colors hover:border-ink-faint disabled:opacity-50"
                    >
                      Show another ({choice + 1} of {bloopers.length})
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy === "blooper"}
                    onClick={() => onUpdate({ blooperChoice: choice >= 0 ? -1 : 0 }, "blooper")}
                    className="inline-flex h-9 items-center rounded-full border border-line px-4 text-[13px] font-semibold transition-colors hover:border-ink-faint disabled:opacity-50"
                  >
                    {choice >= 0 ? "Leave it out" : "Put it back"}
                  </button>
                </div>
              </div>
              {choice >= 0 && bloopers[choice] ? (
                <div className="mt-4 rounded-[18px] bg-pastel-lavender p-4">
                  <pre className="overflow-x-auto rounded-[12px] bg-white px-4 py-3 font-mono text-[14px] leading-[1.6]">{bloopers[choice].lines.join("\n")}</pre>
                  <p className="mt-3 text-[15px] leading-[1.45] font-semibold">“{bloopers[choice].comment}”</p>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    {bloopers[choice].problemTitle} · anonymous, checked: no line of the solution.
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-[14px] text-ink-soft">Left out. The class will not see a blooper.</p>
              )}
            </section>
          )}

          <section aria-labelledby="ai" className="rounded-[24px] border border-line bg-surface p-6 shadow-soft">
            <h2 id="ai" className="text-[18px] font-semibold tracking-[-0.01em]">What the AI wrote</h2>
            <p className="mt-1 text-[13.5px] leading-[1.5] text-ink-soft">
              {data.copySource === "ai"
                ? "Checked before you see it: no solution, no invented numbers, no names. Lines marked “template” are Codey’s own."
                : "The AI was unavailable, so these are Codey’s template texts. The cards say so."}
            </p>
            <ul className="mt-4 space-y-3">
              {texts.map((t) => (
                <li key={t.label} className="text-[14px] leading-[1.5]">
                  <span className="font-semibold">{t.label}</span>
                  {t.generic && <span className="ml-2 rounded-full bg-surface-sunk px-2 py-0.5 text-[11.5px] font-semibold text-ink-soft">template</span>}
                  <span className="block text-ink-soft">{t.text}</span>
                </li>
              ))}
            </ul>
            {titles?.kind === "titles" && (
              <>
                <h3 className="mt-5 text-[14px] font-semibold">Titles · {titles.entries.length}, scroll to see them all</h3>
                <ul className="mt-2 flex max-h-[320px] flex-wrap gap-1.5 overflow-y-auto overscroll-contain border-b border-line pr-1 pb-3">
                  {titles.entries.map((e) => (
                    <li key={e.person.ref} className="rounded-full bg-surface-sunk px-3 py-1 text-[13px]">
                      <span className="text-ink-soft">{nameOf(e.person, "Hidden")}:</span> <span className="font-semibold">{e.title}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <button
            type="button"
            onClick={onSkip}
            disabled={busy === "finish"}
            className="text-[14px] font-semibold text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
          >
            Skip the Wrapped and go back to the dashboard
          </button>
        </div>
      </div>
    </Frame>
  );
}
