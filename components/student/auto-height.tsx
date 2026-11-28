"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

import { EASE_OUT, prefersReducedMotion } from "./motion";

/**
 * Animates its own height whenever its content grows or shrinks (a hint
 * arriving, a note under a line, the solved card), so what sits below glides
 * instead of jumping. Interruptible: a change mid-animation starts from the
 * current height. Clips only while animating, so shadows and focus rings of
 * the content stay visible at rest. Instant under reduced motion.
 */
export function AutoHeight({ children, className = "" }: { children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    let last = content.offsetHeight;
    let running: Animation | null = null;

    const observer = new ResizeObserver(() => {
      const next = content.offsetHeight;
      if (next === last) return;
      const from = running ? box.getBoundingClientRect().height : last;
      last = next;
      running?.cancel();
      running = null;
      if (prefersReducedMotion() || typeof box.animate !== "function") return;
      box.style.overflow = "hidden";
      const animation = box.animate([{ height: `${from}px` }, { height: `${next}px` }], {
        duration: Math.min(420, 220 + Math.abs(next - from) * 0.6),
        easing: EASE_OUT,
      });
      running = animation;
      const done = () => {
        if (running !== animation) return;
        running = null;
        box.style.overflow = "";
      };
      animation.onfinish = done;
      animation.oncancel = done;
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      running?.cancel();
    };
  }, []);

  return (
    <div ref={outer} className={className}>
      {/* flow-root: margins of the content stay inside the measured box */}
      <div ref={inner} className="flow-root">
        {children}
      </div>
    </div>
  );
}
