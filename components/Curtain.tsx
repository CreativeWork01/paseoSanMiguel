"use client";

import { useRef } from "react";
import { gsap, useGSAP, onHeroProgress, READY_EVENT } from "@/lib/gsap";

/** Shortest and longest time the curtain stays down, in seconds. */
const MIN = 1.1;
const MAX = 4.5;

/**
 * The loading curtain: the name, and a number counting up while the first frames of the
 * hero sequence arrive. It lifts as soon as enough of them are in (or after MAX seconds),
 * then tells the page it can start (READY_EVENT). Shown only when html has "is-loading",
 * which the inline script in the layout sets for visitors who allow motion.
 */
export function Curtain() {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const html = document.documentElement;
      if (!html.classList.contains("is-loading")) return;

      const shown = { value: 0 };
      let target = 0;
      let lifted = false;
      const started = performance.now();

      const lift = () => {
        if (lifted) return;
        lifted = true;
        gsap
          .timeline({
            onComplete: () => {
              html.classList.remove("is-loading");
            },
          })
          .to(shown, {
            value: 1,
            duration: 0.35,
            ease: "power1.out",
            onUpdate: paint,
          })
          .to("[data-curtain-text]", { yPercent: -160, duration: 0.7, ease: "power3.in", stagger: 0.05 }, "+=0.1")
          .add(() => {
            window.dispatchEvent(new Event(READY_EVENT));
          })
          .to(root.current, { yPercent: -100, duration: 1.1, ease: "power4.inOut" }, "-=0.25");
      };

      function paint() {
        if (count.current) count.current.textContent = String(Math.round(shown.value * 100)).padStart(3, "0");
        // The "scale" property, not "transform": that is what the bar's scale-x-0 class sets.
        if (bar.current) bar.current.style.scale = `${shown.value} 1`;
      }

      // The words stay hidden (see ".curtain [data-curtain-text]" in globals.css) until the
      // display font has arrived, so the name is never shown in a stand-in font and then
      // redrawn in the real one. `wordsIn` is when they came on.
      let wordsIn = 0;
      let cancelled = false;
      const bringIn = () => {
        if (cancelled || wordsIn) return;
        wordsIn = performance.now();
        gsap.fromTo(
          "[data-curtain-text]",
          { yPercent: 160, visibility: "visible" },
          { yPercent: 0, duration: 1, ease: "power4.out", stagger: 0.08 },
        );
      };
      document.fonts.ready.then(bringIn);
      const fallback = window.setTimeout(bringIn, 2500);

      // The number eases towards the real progress, so it never jumps.
      const tick = () => {
        if (lifted) return;
        shown.value += (target - shown.value) * 0.08;
        paint();
        const now = performance.now();
        const read = wordsIn > 0 && (now - wordsIn) / 1000 > MIN;
        if ((target >= 1 && shown.value > 0.94 && read) || (now - started) / 1000 > MAX) lift();
      };
      gsap.ticker.add(tick);
      const off = onHeroProgress((value) => {
        target = value;
      });

      return () => {
        cancelled = true;
        window.clearTimeout(fallback);
        off();
        gsap.ticker.remove(tick);
      };
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="curtain fixed inset-0 z-[100] flex-col justify-between bg-ember p-[var(--gutter)] text-paper"
    >
      <div className="bricks pointer-events-none absolute inset-0 text-paper opacity-[0.05]" />
      <div className="label -my-2 overflow-hidden py-2">
        <span data-curtain-text className="block">
          Restaurante Salvadoreño
        </span>
      </div>
      {/* The masks are padded (and pulled back by the same amount) so they hide the text
          sliding in without cutting the tails of letters like "g". */}
      <div className="-my-[0.3em] overflow-hidden py-[0.3em] text-[clamp(2.75rem,9vw,9rem)]">
        <p data-curtain-text className="display">
          Paseo San Miguel
        </p>
      </div>
      <div>
        <div className="-my-3 flex items-end justify-between overflow-hidden py-3">
          <span data-curtain-text className="label block">
            Los Angeles
          </span>
          <span data-curtain-text ref={count} className="display block text-[clamp(2rem,4vw,3.5rem)] tabular-nums">
            000
          </span>
        </div>
        <span className="mt-4 block h-px w-full bg-paper/20">
          <span ref={bar} className="block h-full origin-left scale-x-0 bg-paper" />
        </span>
      </div>
    </div>
  );
}
