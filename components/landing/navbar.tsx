"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";

import { CodeyBadge } from "@/components/brand/codey-mark";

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
 */

const LINKS = [
  { href: "/", label: "Home", current: true },
  { href: "#how-it-works", label: "How it works" },
  { href: "/teacher", label: "Teachers" },
  { href: "/student", label: "Students" },
] as const;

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

/** Pill button whose label rolls up on hover while the pill scales to 1.05. */
function EnterCodeButton({ className = "", onClick }: { className?: string; onClick?: () => void }) {
  const label = (
    <>
      Enter code
      <ArrowUpRight className="size-[14px]" />
    </>
  );
  return (
    <Link
      href="/student"
      onClick={onClick}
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
    </Link>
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div role="banner" className="fixed inset-x-0 top-0 z-[1000]">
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
                      aria-current={"current" in link ? "page" : undefined}
                      className="flex h-11 items-center rounded-[0.75rem] px-[14px] text-[15px] tracking-[-0.01em] text-[#4c4c4c] opacity-80 transition-[opacity,background-color] duration-300 hover:bg-[#f4f4f2] hover:opacity-100 aria-[current=page]:font-semibold aria-[current=page]:text-[#131313] aria-[current=page]:opacity-100 lg:rounded-full lg:hover:bg-transparent"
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
