"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * A small brick arch, the shape of the building's windows, that trails just below and to
 * the right of the pointer. It leans into the movement like something carried, and stands
 * straight again when the pointer rests. Over links and buttons it fills in, without growing;
 * a click presses it down for a moment. It blends with whatever is under it (difference
 * blending: light on dark, dark on light). The real cursor stays; this is only an accent,
 * and only for a mouse.
 */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const arch = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const inner = arch.current!;
        const x = gsap.quickTo(el, "x", { duration: 0.55, ease: "power3" });
        const y = gsap.quickTo(el, "y", { duration: 0.55, ease: "power3" });
        const lean = gsap.quickSetter(inner, "rotation", "deg");
        let targetX = 0;
        let shown = false;
        let over = false;

        const move = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          targetX = event.clientX;
          x(event.clientX);
          y(event.clientY);
          if (!shown) {
            shown = true;
            gsap.set(el, { x: event.clientX, y: event.clientY });
            gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 });
            gsap.fromTo(inner, { scale: 0.4 }, { scale: 1, duration: 0.7, ease: "back.out(2)" });
          }
          const now = Boolean((event.target as Element | null)?.closest?.("a, button, [role=tab]"));
          if (now === over) return;
          over = now;
          gsap.to("[data-cursor-fill]", { opacity: over ? 1 : 0, duration: 0.3, overwrite: true });
          gsap.to(inner, { y: over ? -4 : 0, duration: 0.45, ease: "power3.out", overwrite: "auto" });
        };
        const leave = () => {
          shown = false;
          gsap.to(el, { autoAlpha: 0, duration: 0.3 });
        };
        const press = () => gsap.to(inner, { scale: 0.78, duration: 0.15, ease: "power2.out", overwrite: "auto" });
        const release = () => gsap.to(inner, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)", overwrite: "auto" });

        // The further the arch trails behind the pointer, the more it leans.
        const tick = () => {
          if (!shown) return;
          const behind = targetX - Number(gsap.getProperty(el, "x"));
          lean(gsap.utils.clamp(-24, 24, behind * 0.45));
        };
        gsap.ticker.add(tick);

        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("pointerdown", press, { passive: true });
        window.addEventListener("pointerup", release, { passive: true });
        document.documentElement.addEventListener("pointerleave", leave);
        return () => {
          gsap.ticker.remove(tick);
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerdown", press);
          window.removeEventListener("pointerup", release);
          document.documentElement.removeEventListener("pointerleave", leave);
        };
      });
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none invisible fixed left-0 top-0 z-[90] text-paper mix-blend-difference will-change-transform"
    >
      {/* Hung a little below and to the right of the pointer, and leaning from its top. */}
      <div ref={arch} className="ml-3.5 mt-4 origin-top will-change-transform">
        <svg viewBox="0 0 20 24" fill="none" className="block h-[22px] w-auto overflow-visible">
          <path data-cursor-fill d="M2 23V10a8 8 0 0 1 16 0v13Z" fill="currentColor" opacity="0" />
          <path d="M2 23V10a8 8 0 0 1 16 0v13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
