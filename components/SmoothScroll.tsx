"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, MQ, READY_EVENT } from "@/lib/gsap";
import { setLenis } from "@/lib/lenis";

/**
 * Lenis smooth scrolling driven by GSAP's ticker and kept in sync with ScrollTrigger.
 * Skipped when the visitor prefers reduced motion (native scrolling instead).
 */
export function SmoothScroll() {
  useEffect(() => {
    if (!window.matchMedia(MQ.motion).matches) return;

    const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -72 } });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Hold the page still while the loading curtain is down.
    const start = () => lenis.start();
    if (document.documentElement.classList.contains("is-loading")) {
      lenis.stop();
      window.addEventListener(READY_EVENT, start, { once: true });
    }

    return () => {
      window.removeEventListener(READY_EVENT, start);
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
