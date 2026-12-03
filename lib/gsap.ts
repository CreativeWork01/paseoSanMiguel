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

/** Fired on window when the opening (Hero.tsx) hands the page over: from here it can be scrolled. */
export const READY_EVENT = "psm:ready";
