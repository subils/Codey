"use client";

import { useSyncExternalStore } from "react";

/*
 * Motion helpers of the student screen. Every authored motion checks
 * prefers-reduced-motion first: under it, state changes are instant.
 */

export const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
/** A small overshoot for the character and the badges. */
export const EASE_SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

const REDUCED = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(REDUCED).matches;
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Live value of prefers-reduced-motion (false on the server). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}
