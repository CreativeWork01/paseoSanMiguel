"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * A small disc that trails the pointer and blends with whatever is under it (difference
 * blending: light on dark, dark on light, inverted over photos). It swells over links and
 * buttons. The real cursor stays; this is only an accent, and only for a mouse.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const el = dot.current!;
      const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
      const y = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
      let shown = false;

      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        x(event.clientX);
        y(event.clientY);
        if (!shown) {
          shown = true;
          gsap.set(el, { x: event.clientX, y: event.clientY });
          gsap.to(el, { autoAlpha: 1, duration: 0.4 });
        }
        const over = (event.target as Element | null)?.closest?.("a, button, [role=tab]");
        gsap.to(el, { scale: over ? 4.2 : 1, duration: 0.45, ease: "power3.out", overwrite: "auto" });
      };
      const leave = () => {
        shown = false;
        gsap.to(el, { autoAlpha: 0, duration: 0.3 });
      };

      window.addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      return () => {
        window.removeEventListener("pointermove", move);
        document.documentElement.removeEventListener("pointerleave", leave);
      };
    });
  });

  return (
    <div
      ref={dot}
      aria-hidden="true"
      className="pointer-events-none invisible fixed left-0 top-0 z-[90] -ml-2 -mt-2 h-4 w-4 rounded-full bg-paper mix-blend-difference will-change-transform"
    />
  );
}
