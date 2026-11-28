"use client";

import { useLayoutEffect, useRef } from "react";

import { EASE_OUT, EASE_SPRING, prefersReducedMotion } from "./motion";
import { Body, Face, type Mood, type Shape } from "./visuals";

/*
 * The student's own character at the bottom of the index rail, reacting to
 * the sheet in view (DESIGN.md "Personaje del alumno"):
 *   calm      working, nothing to report
 *   worried   2 blocks in a row need another look (or an explanation is off)
 *   stuck     Codey just sent a hint
 *   happy     the problem in view is solved
 *   celebrate every problem of the session is solved
 * Faces cross-fade with a blink (each face squashes vertically as it fades),
 * the body leans with a soft spring and gives a small squash on every change;
 * happy hops once, celebrate hops twice and lets three sparkles out. Under
 * reduced motion every change is instant.
 */

export type StudentMood = "calm" | "worried" | "stuck" | "happy" | "celebrate";

const FACE: Record<StudentMood, Mood> = {
  calm: "calm",
  worried: "worried",
  stuck: "confused",
  happy: "solved",
  celebrate: "solved",
};
const FACES: Mood[] = ["calm", "worried", "confused", "solved"];

const SAY: Record<StudentMood, string> = {
  calm: "working",
  worried: "a bit worried",
  stuck: "stuck, read the hint",
  happy: "happy, problem solved",
  celebrate: "celebrating, every problem solved",
};

const SPARKLES = [
  { className: "-top-[7px] -left-[9px] size-[13px] text-sun", delay: 0 },
  { className: "-top-[11px] right-[-5px] size-[11px] text-rose", delay: 90 },
  { className: "top-[18px] -right-[13px] size-[9px] text-sky", delay: 170 },
];

export function MoodAvatar({
  shape,
  color,
  mood,
  name,
  className = "size-12",
}: {
  shape: Shape;
  color: string;
  mood: StudentMood;
  name: string;
  className?: string;
}) {
  const figure = useRef<HTMLSpanElement>(null);
  const previous = useRef(mood);

  useLayoutEffect(() => {
    if (previous.current === mood) return;
    previous.current = mood;
    const el = figure.current;
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    if (mood === "happy" || mood === "celebrate") {
      const hop = [
        { translate: "0 0", scale: "1" },
        { translate: "0 1px", scale: "1.08 0.9", offset: 0.14 },
        { translate: "0 -9px", scale: "0.95 1.06", offset: 0.38 },
        { translate: "0 0", scale: "1.05 0.94", offset: 0.6 },
        { translate: "0 0", scale: "1" },
      ];
      el.animate(hop, { duration: 620, easing: EASE_OUT, iterations: mood === "celebrate" ? 2 : 1 });
      return;
    }
    el.animate(
      [
        { scale: "1" },
        { scale: "1.07 0.92", offset: 0.3 },
        { scale: "0.97 1.04", offset: 0.65 },
        { scale: "1" },
      ],
      { duration: 480, easing: EASE_SPRING },
    );
  }, [mood]);

  const face = FACE[mood];
  return (
    <span className={`relative inline-flex ${className}`} title={`${name}: ${SAY[mood]}`}>
      <span ref={figure} data-mood={mood} className="student-mood relative block size-full" style={{ transformOrigin: "50% 90%" }}>
        <svg viewBox="0 0 64 64" role="img" aria-label={`You, ${name}: ${SAY[mood]}`} className="size-full overflow-visible">
          <Body shape={shape} color={color} />
          {FACES.map((f) => (
            <g key={f} className="student-face" data-on={f === face}>
              <Face mood={f} />
            </g>
          ))}
        </svg>
      </span>
      {mood === "celebrate" &&
        SPARKLES.map((s, i) => (
          <svg
            key={i}
            viewBox="0 0 16 16"
            aria-hidden="true"
            className={`student-sparkle pointer-events-none absolute ${s.className}`}
            style={{ animationDelay: `${s.delay}ms, ${s.delay + 800}ms` }}
          >
            <path d="M8 0c.6 4.2 3.8 7.4 8 8-4.2.6-7.4 3.8-8 8-.6-4.2-3.8-7.4-8-8 4.2-.6 7.4-3.8 8-8Z" fill="currentColor" />
          </svg>
        ))}
    </span>
  );
}
