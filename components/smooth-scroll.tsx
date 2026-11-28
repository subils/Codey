"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/*
 * Smooth wheel/trackpad scrolling on every page (Lenis, same setup as Faktu).
 * Lenis drives the window's native scroll with requestAnimationFrame, so
 * scroll listeners and IntersectionObservers keep working as usual.
 *
 * - Section links (`#id` or `/#id`) become an animated Lenis scroll instead of
 *   the browser's instant jump, which would fight Lenis and look like a cut.
 *   The logo (`/`) on the home page scrolls back to the top.
 * - Arriving on `/` with a hash (from another page or a direct link) scrolls
 *   smoothly to that section once it is mounted.
 * - Elements with their own scrolling are left alone: any inner scroller
 *   that can still move that way (`allowNestedScroll`, e.g. the student
 *   worksheet and its scroll-snap pages), anything inside
 *   `[data-lenis-prevent]` and the Blockly workspace (it uses the wheel to
 *   move around the blocks).
 * - The space left for the fixed navbar comes from `scroll-padding-top` on
 *   <html> (globals.css): Lenis subtracts it (and any scroll-margin), and the
 *   native jump used under reduced motion honours it too. No offset here.
 * - Respects prefers-reduced-motion. Renders nothing.
 */

/** Clicks are deliberate: a bit faster than wheel inertia. */
const CLICK_SCROLL_OPTS = {
  duration: 0.8,
  easing: (t: number) => 1 - Math.pow(1 - t, 3),
};

/** The running Lenis instance (null under reduced motion or before mount). */
let activeLenis: Lenis | null = null;

/**
 * Smoothly scrolls the page to the top, then calls `done`. Uses Lenis when it
 * runs and the native scroll otherwise, so callers do not care which.
 */
export function scrollToTop(done?: () => void) {
  if (window.scrollY < 2) return done?.();
  if (activeLenis) {
    activeLenis.scrollTo(0, { ...CLICK_SCROLL_OPTS, onComplete: () => done?.() });
    return;
  }
  window.scrollTo({ top: 0 });
  done?.();
}

function sectionHash(href: string): string | null {
  if (href.startsWith("#") && href !== "#") return href;
  if (href.startsWith("/#") && href !== "/#") return href.slice(1);
  return null;
}

/** Nodes whose wheel events must keep their own scrolling. */
function hasOwnScroll(node: HTMLElement): boolean {
  return Boolean(node.closest("[data-lenis-prevent], .blocklySvg, .blocklyFlyout, .blocklyWidgetDiv, .blocklyDropDownDiv"));
}

export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.1,
      // easeOutExpo: quick start, long soft stop.
      easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      // Inner scrollers (the student worksheet with its scroll-snap pages, the
      // code panels, the teacher's session panel) keep native scrolling.
      allowNestedScroll: true,
      prevent: hasOwnScroll,
    });
    lenisRef.current = lenis;
    activeLenis = lenis;

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    function onClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as HTMLElement).closest("a");
      const href = link?.getAttribute("href");
      if (!href) return;

      const hash = sectionHash(href);
      if (hash) {
        // From another page let Next navigate; the effect below scrolls on arrival.
        if (window.location.pathname !== "/") return;
        const target = document.querySelector(hash);
        if (!target) return;
        event.preventDefault();
        history.replaceState(null, "", hash);
        lenis.scrollTo(target as HTMLElement, CLICK_SCROLL_OPTS);
        return;
      }

      // Logo on the home page: Next does nothing (same route), so scroll up.
      if (href === "/" && window.location.pathname === "/") {
        event.preventDefault();
        history.replaceState(null, "", "/");
        lenis.scrollTo(0, CLICK_SCROLL_OPTS);
      }
    }
    // Capture phase: runs before next/link, whose own handler then sees
    // defaultPrevented and skips its instant hash jump.
    document.addEventListener("click", onClick, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      cancelAnimationFrame(frame);
      lenisRef.current = null;
      activeLenis = null;
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    if (pathname !== "/") return;
    const hash = window.location.hash;
    if (!hash || hash === "#") return;
    const target = document.querySelector(hash);
    const lenis = lenisRef.current;
    if (!target || !lenis) return;
    lenis.scrollTo(target as HTMLElement, CLICK_SCROLL_OPTS);
  }, [pathname]);

  return null;
}
