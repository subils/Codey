"use client";

import { useEffect, useRef, useState } from "react";

import type { Announcement } from "@/lib/contracts";

import { EASE_OUT, EASE_SPRING, useReducedMotion } from "./motion";

/*
 * The teacher's message to the whole class ("Class ends in 5 minutes"),
 * shown on top of the student's screen wherever they are in the worksheet.
 * It arrives with the session refresh (every 10 s, or on coming back to the
 * tab), drops in from the top, is announced once to screen readers, and
 * stays until the student presses "Got it". A newer message replaces it. The
 * last message the student dismissed is remembered in this browser, so a
 * reload does not bring it back.
 */

const STORAGE_PREFIX = "codey.announcement.seen.";
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function readSeen(studentId: string): string | null {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + studentId);
  } catch {
    return null;
  }
}

function writeSeen(studentId: string, id: string) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + studentId, id);
  } catch {
    // Storage blocked (private mode): it just shows again after a reload.
  }
}

function MegaphoneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M3.5 9.8v4.4a1.5 1.5 0 0 0 1.5 1.5h1.8L16.5 19.5v-15L6.8 8.3H5a1.5 1.5 0 0 0-1.5 1.5Z" />
      <path d="M7.8 15.9 9 20h2.4" />
      <path d="M19.5 9.3a3.6 3.6 0 0 1 0 5.4" />
    </svg>
  );
}

export function AnnouncementBanner({ studentId, announcements }: { studentId: string; announcements: Announcement[] }) {
  const reduced = useReducedMotion();
  const latest = announcements[0] ?? null;
  // null until the browser storage has been read (avoids a flash on reload).
  const [seen, setSeen] = useState<string | null | undefined>(undefined);
  const [shown, setShown] = useState<Announcement | null>(null);
  const [visible, setVisible] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser storage on mount
    setSeen(readSeen(studentId));
  }, [studentId]);

  // A new message the student has not dismissed: mount it (hidden)…
  useEffect(() => {
    if (seen === undefined || !latest || latest.id === seen || latest.id === shown?.id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a newer announcement arrived with the refresh
    setShown(latest);
    setVisible(false);
  }, [latest, seen, shown?.id]);

  // …then, once it is in the DOM, let it drop in (two frames so the hidden
  // state is painted first and the transition runs).
  const shownId = shown?.id ?? null;
  useEffect(() => {
    if (!shownId) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [shownId]);

  function dismiss() {
    if (!shown) return;
    writeSeen(studentId, shown.id);
    setSeen(shown.id);
    setVisible(false);
    const id = shown.id;
    window.setTimeout(() => setShown((current) => (current?.id === id ? null : current)), reduced ? 0 : 260);
  }

  // Escape also dismisses it while it is on screen.
  useEffect(() => {
    if (!shown || !visible) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <>
      {/* Present before the message changes, so screen readers announce it once. */}
      <p className="sr-only" role="status" aria-live="assertive">
        {shown && visible ? `Message from your teacher: ${shown.text}` : ""}
      </p>

      {shown && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-3 sm:top-5">
          <section
            aria-label="Message from your teacher"
            className="pointer-events-auto w-full max-w-[560px] rounded-[20px] bg-ink text-white shadow-[0_2px_4px_rgb(22_22_22/0.12),0_24px_56px_-16px_rgb(22_22_22/0.55)]"
            style={{
              opacity: visible ? 1 : 0,
              transform: reduced || visible ? "none" : "translateY(-24px) scale(0.96)",
              transition: reduced
                ? "opacity 120ms linear"
                : `opacity 260ms ${EASE_OUT}, transform 520ms ${visible ? EASE_SPRING : EASE_OUT}`,
            }}
          >
            <div className="flex items-start gap-4 px-5 py-4">
              <span
                className="grid size-11 flex-none place-items-center rounded-full bg-sun text-ink"
                style={{
                  transform: reduced || visible ? "none" : "rotate(-18deg) scale(0.6)",
                  transition: reduced ? undefined : `transform 640ms ${EASE_SPRING} 80ms`,
                }}
              >
                <MegaphoneIcon className="size-[22px]" />
              </span>
              <div className="min-w-0 flex-1 pt-[2px]">
                <p className="text-[12.5px] font-semibold tracking-[0.02em] text-white/65 uppercase">
                  From your teacher · {time.format(new Date(shown.createdAt))}
                </p>
                <p className="mt-1 text-[17px] leading-[1.4] font-semibold tracking-[-0.01em] text-pretty">{shown.text}</p>
              </div>
              <button
                ref={buttonRef}
                type="button"
                onClick={dismiss}
                className="mt-[2px] flex h-9 flex-none items-center rounded-full bg-white/12 px-4 text-[13.5px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun active:scale-[0.97]"
              >
                Got it
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
