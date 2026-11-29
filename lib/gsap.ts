"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
gsap.defaults({ ease: "power3.out", duration: 0.9 });
// A phone's toolbar sliding in and out is not a real resize: do not re-measure the page for it.
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, SplitText, useGSAP };

/** Media queries used with gsap.matchMedia() so effects degrade gracefully. */
export const MQ = {
  desktop: "(min-width: 1024px)",
  /** Wider than tall: the "wide:" variant in globals.css. */
  wide: "(min-aspect-ratio: 5/4)",
  motion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
} as const;

/** Fired on window when the loading curtain starts to lift. */
export const READY_EVENT = "psm:ready";

/** Runs `callback` once the loading curtain is out of the way (straight away if there is none). */
export function whenReady(callback: () => void) {
  const html = document.documentElement;
  if (!html.classList.contains("is-loading")) {
    callback();
    return () => {};
  }
  window.addEventListener(READY_EVENT, callback, { once: true });
  return () => window.removeEventListener(READY_EVENT, callback);
}

/* ── How much of the hero is ready (0–1: its film has its first picture); the loading curtain shows it. ── */
let loaded = 0;
const listeners = new Set<(value: number) => void>();

export function reportHeroProgress(value: number) {
  loaded = Math.max(loaded, Math.min(1, value));
  listeners.forEach((listener) => listener(loaded));
}

export function onHeroProgress(listener: (value: number) => void) {
  listeners.add(listener);
  listener(loaded);
  return () => {
    listeners.delete(listener);
  };
}
