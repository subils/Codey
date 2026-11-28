"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

import { CodeyBadge } from "@/components/brand/codey-mark";
import { openHeroJoin } from "@/components/landing/hero-join";

/*
 * Navbar modelled on catalis-temlis.webflow.io: a fixed white strip plus a
 * centered white "notch" joined to it by two 24px inverted corners, items
 * popping in from the center on load (0.5s sine.out) and a rolling-label
 * pill button (500ms outQuad).
 *
 * One spacing system so every gap reads the same:
 * - 8px inner inset on both ends (logo on the left, button on the right);
 * - 28px between the logo and the first link, between links, and between
 *   the last link and the button (14px gap + 14px link padding);
 * - logo and button share the same 44px height.
 *
 * On scroll (Catalis IX2 "Navbar Spacer"): the 12px white strip collapses
 * over the first 5% of the page scroll, smoothed, so the notch rises flush to
 * the top; scrolling back up brings it down again. The links point to the
 * landing's real sections and the one in view is marked (scroll-spy).
 */

const LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#topics", label: "Topics" },
  { href: "#for-teachers", label: "For teachers" },
  { href: "#contact", label: "Contact" },
] as const;

/** Height of the white strip above the notch (the hero's 0.75rem frame). */
const STRIP_PX = 12;
/** Share of the page scroll over which the strip collapses (Catalis: 0 → 5%). */
const STRIP_COLLAPSE_AT = 0.05;
/** Per-frame catch-up toward the scroll position (Catalis smoothing: 50). */
const STRIP_SMOOTHING = 0.2;
/** A section counts as "in view" once its top passes this share of the viewport. */
const SPY_LINE = 0.4;

/**
 * Collapses the strip by sliding the whole bar up (a composited translate, no
 * layout) and returns the href of the section in view.
 */
function useScrollState(barRef: RefObject<HTMLDivElement | null>) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sections = LINKS.flatMap((l) => {
      const el = document.querySelector<HTMLElement>(l.href);
      return el ? [{ href: l.href, el }] : [];
    });

    let shown = -1;
    let frame = 0;

    const tick = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      const target = Math.min(1, progress / STRIP_COLLAPSE_AT);
      const next = reduce || shown < 0 ? target : shown + (target - shown) * STRIP_SMOOTHING;
      shown = Math.abs(target - next) < 0.002 ? target : next;
      bar.style.translate = `0 ${(-shown * STRIP_PX).toFixed(2)}px`;

      const line = window.innerHeight * SPY_LINE;
      let current: string | null = null;
      for (const s of sections) if (s.el.getBoundingClientRect().top <= line) current = s.href;
      if (max > 0 && window.scrollY >= max - 2 && sections.length) current = sections[sections.length - 1].href;
      setActive(current);

      if (shown !== target) frame = requestAnimationFrame(tick);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [barRef]);

  return active;
}

const ITEM_COUNT = LINKS.length + 2; // logo + links + button
const STAGGER_TOTAL = 0.5; // GSAP stagger { amount: .5, from: "center" }

function popDelay(index: number): CSSProperties {
  const center = (ITEM_COUNT - 1) / 2;
  const distance = Math.abs(index - center) / center;
  return { animationDelay: `${(distance * STAGGER_TOTAL).toFixed(3)}s` };
}

const OUT_QUAD = "ease-[cubic-bezier(0.25,0.46,0.45,0.94)]";

function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Pill button whose label rolls up on hover while the pill scales to 1.05.
 * It does not navigate: it scrolls back to the hero and opens the join box
 * there (hero-join.tsx).
 */
function EnterCodeButton({ className = "", onClick }: { className?: string; onClick?: () => void }) {
  const label = (
    <>
      Enter code
      <ArrowUpRight className="size-[14px]" />
    </>
  );
  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        openHeroJoin();
      }}
      className={`group relative flex h-11 flex-none items-center justify-center overflow-hidden rounded-full bg-[#1d1d1d] px-[18px] text-[15px] font-medium tracking-[-0.01em] text-white transition-[scale,background-color] duration-500 ${OUT_QUAD} hover:scale-105 hover:bg-black focus-visible:scale-105 ${className}`}
    >
      <span className="relative block">
        <span
          className={`flex items-center gap-[6px] transition-[translate,scale] duration-500 ${OUT_QUAD} group-hover:-translate-y-[180%] group-hover:scale-0 group-focus-visible:-translate-y-[180%] group-focus-visible:scale-0`}
        >
          {label}
        </span>
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex translate-y-[120%] scale-0 items-center gap-[6px] transition-[translate,scale] duration-500 ${OUT_QUAD} group-hover:translate-y-0 group-hover:scale-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100`}
        >
          {label}
        </span>
      </span>
    </button>
  );
}

function Corner({ side }: { side: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`absolute top-0 hidden size-6 md:block ${side === "left" ? "-left-6" : "-right-6"}`}
    >
      <path
        fill="#fff"
        d={side === "left" ? "M24 24C24 10.7452 13.2548 0 0 0H24V24Z" : "M0 24C0 10.7452 10.7452 0 24 0H0V24Z"}
      />
    </svg>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const active = useScrollState(barRef);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div ref={barRef} role="banner" className="fixed inset-x-0 top-0 z-[1000] will-change-[translate]">
      {/* white strip matching the hero's 0.75rem frame */}
      <div className="h-3 bg-white" />

      <div className="px-3 md:px-8 lg:px-[3.25rem]">
        <div className="mx-auto flex w-3/4 max-w-[30rem] flex-col items-stretch md:w-full lg:max-w-[80rem] lg:items-center">
          <div className="relative flex items-center justify-between gap-[14px] rounded-b-[1.5rem] bg-white p-2 lg:justify-start">
            <Link
              href="/"
              aria-label="Codey home"
              aria-current="page"
              className="nav-pop flex-none rounded-full"
              style={popDelay(0)}
            >
              <CodeyBadge className="size-11" />
            </Link>

            <nav
              aria-label="Main"
              className={`absolute inset-x-0 top-[calc(100%+0.5rem)] transition-[opacity,translate,visibility] duration-500 lg:visible lg:static lg:translate-y-0 lg:opacity-100 ${
                open
                  ? "visible translate-y-0 opacity-100 ease-out"
                  : "invisible -translate-y-3 opacity-0 ease-[cubic-bezier(0.6,-0.28,0.735,0.045)]"
              }`}
            >
              <ul className="flex flex-col gap-1 rounded-[1.25rem] bg-white p-2 shadow-[0_16px_40px_-16px_rgb(20_20_30/0.28)] lg:flex-row lg:items-center lg:gap-0 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none">
                {LINKS.map((link, i) => (
                  <li key={link.label} className="nav-pop" style={popDelay(i + 1)}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={active === link.href ? "location" : undefined}
                      className="flex h-11 items-center rounded-[0.75rem] px-[14px] text-[15px] tracking-[-0.01em] text-[#4c4c4c] opacity-80 transition-[opacity,background-color,color] duration-300 hover:bg-[#f4f4f2] hover:opacity-100 aria-[current=location]:text-[#131313] aria-[current=location]:opacity-100 lg:rounded-full lg:hover:bg-transparent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li className="mt-1 lg:hidden">
                  <EnterCodeButton className="w-full" onClick={() => setOpen(false)} />
                </li>
              </ul>
            </nav>

            <div className="flex items-center gap-2 lg:ml-0">
              <div className="nav-pop hidden md:block" style={popDelay(ITEM_COUNT - 1)}>
                <EnterCodeButton />
              </div>

              <button
                type="button"
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="flex size-11 items-center justify-center rounded-full transition-colors duration-300 hover:bg-[#f4f4f2] lg:hidden"
              >
                <span data-open={open} className="burger relative block size-6">
                  <span className="burger__line burger__line--first" />
                  <span className="burger__line burger__line--second" />
                  <span className="burger__line burger__line--third" />
                </span>
              </button>
            </div>

            <Corner side="left" />
            <Corner side="right" />
          </div>
        </div>
      </div>
    </div>
  );
}
