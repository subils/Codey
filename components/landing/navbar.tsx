"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";

import { CodeyBadge } from "@/components/brand/codey-mark";

/*
 * Replica of the catalis-temlis.webflow.io navbar, attribute by attribute:
 * - fixed to the top: a 0.75rem white strip plus a centered white "notch"
 *   (0.5rem padding, 2rem gaps, 1.5rem bottom radius) joined to the strip by
 *   two 24px inverted corners;
 * - links 0.875rem, padding 0.5rem 1.5rem, #4c4c4c at 80% opacity, opacity
 *   transition 0.3s; current link full opacity, #131313, weight 600;
 * - #1d1d1d pill button (0.75rem 1.25rem, 1rem text, 2rem radius) whose label
 *   rolls up on hover while the button scales to 1.05 (500ms outQuad);
 * - on load every item pops from scale 0 to 1, staggered from the center over
 *   0.5s (GSAP sine.out);
 * - below 992px a white 2.5rem burger that morphs into an X and a rounded
 *   dropdown panel; below 768px the corners hide and the notch narrows to 75%.
 */

const LINKS = [
  { href: "/", label: "Home", current: true },
  { href: "#how-it-works", label: "How it works" },
  { href: "/teacher", label: "Teachers" },
  { href: "/student", label: "Students" },
] as const;

// logo + links + button, in visual order; the stagger radiates from the center.
const ITEM_COUNT = LINKS.length + 2;
const STAGGER_TOTAL = 0.5; // seconds, GSAP stagger { amount: .5, from: "center" }

function popDelay(index: number): CSSProperties {
  const center = (ITEM_COUNT - 1) / 2;
  const distance = Math.abs(index - center) / center;
  return { animationDelay: `${(distance * STAGGER_TOTAL).toFixed(3)}s` };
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
      {/* nav_space: white strip matching the hero's 0.75rem frame */}
      <div className="h-3 bg-white" />

      <div className="px-3 md:px-8 lg:px-[3.25rem]">
        <div className="mx-auto flex w-3/4 flex-col items-stretch md:w-full md:max-w-[30rem] lg:max-w-[80rem] lg:items-center">
          <div className="relative flex items-center justify-between gap-8 rounded-b-[1.5rem] bg-white p-2 lg:items-stretch lg:justify-start">
            <Link
              href="/"
              aria-label="Codey home"
              aria-current="page"
              className="nav-pop flex items-center justify-center"
              style={popDelay(0)}
            >
              <CodeyBadge className="size-9 lg:size-[2.92rem]" />
            </Link>

            <div className="flex flex-1 items-center justify-end pr-4 lg:flex-none lg:justify-center lg:gap-12 lg:pr-0">
              <nav
                aria-label="Main"
                className={`absolute inset-x-4 top-[110%] mx-auto max-w-[30rem] transition-[opacity,transform,visibility] duration-500 lg:visible lg:static lg:max-w-none lg:translate-y-0 lg:opacity-100 ${
                  open
                    ? "visible translate-y-0 opacity-100 ease-out"
                    : "invisible -translate-y-3 opacity-0 ease-[cubic-bezier(0.6,-0.28,0.735,0.045)]"
                }`}
              >
                <ul className="flex flex-col items-start gap-2 rounded-[0.75rem] bg-white p-4 max-[479px]:p-3 lg:flex-row lg:items-center lg:gap-0 lg:rounded-none lg:bg-transparent lg:p-0">
                  {LINKS.map((link, i) => (
                    <li key={link.label} className="nav-pop lg:flex" style={popDelay(i + 1)}>
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        aria-current={"current" in link ? "page" : undefined}
                        className="flex items-center gap-2 px-2 py-1 text-[0.875rem] text-[#4c4c4c] opacity-80 transition-opacity duration-300 hover:opacity-100 aria-[current=page]:font-semibold aria-[current=page]:text-[#131313] aria-[current=page]:opacity-100 md:py-2 lg:px-6"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="flex items-center justify-between gap-0 lg:justify-start lg:gap-5">
              <div className="nav-pop hidden items-center justify-center gap-4 md:flex" style={popDelay(ITEM_COUNT - 1)}>
                <Link href="/student" className="roll-button group">
                  <span className="relative block">
                    <span className="roll-button__one block">Get started</span>
                    <span aria-hidden="true" className="roll-button__two absolute inset-x-0 top-0 block">
                      Get started
                    </span>
                  </span>
                </Link>
              </div>

              <button
                type="button"
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="pl-4 lg:hidden"
              >
                <span data-open={open} className="burger relative block size-9 rounded-[0.38rem] bg-white md:size-10">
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
