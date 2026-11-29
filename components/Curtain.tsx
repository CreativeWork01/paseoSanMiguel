"use client";

import { useRef } from "react";
import { gsap, useGSAP, onHeroProgress, READY_EVENT } from "@/lib/gsap";
import { createArchWindow, curtainWindow } from "@/lib/archWindow";
import { reportWindowGrow } from "@/lib/entrance";

/** Shortest and longest time the curtain stays down, in seconds. */
const MIN = 1.3;
const MAX = 4.5;

/**
 * The loading curtain: a dark wall with one arched window in it, the shape of the
 * building's windows and of the mark in the header. The window is a real opening: what is
 * seen through it is the page itself, the street the site begins on (held small, so the
 * whole house stands in the window: see lib/entrance.ts).
 *
 * While the first frames of the hero sequence arrive, the window opens from its sill
 * upwards and a fine line draws itself round it, both following the number that counts
 * up. When enough frames are in (or after MAX seconds) the words leave and the window
 * grows until the wall has gone past the edges of the screen: you are standing in the
 * street. The page is told it can start (READY_EVENT) as the window begins to grow.
 * The way into the dining room is the same gesture (see lib/archWindow.ts, Inside.tsx).
 *
 * Shown only when html has "is-loading", which the inline script in the layout sets for
 * visitors who allow motion.
 */
export function Curtain() {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const wall = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const html = document.documentElement;
      const el = root.current;
      if (!el || !html.classList.contains("is-loading")) return;

      if (!svg.current || !wall.current) return;

      /** How much of the hero sequence is in (eased). */
      const shown = { value: 0 };
      let target = 0;
      let lifted = false;
      let cancelled = false;
      const started = performance.now();

      // The name stands just under the window's sill, wherever that is on this screen.
      const setSill = () => el.style.setProperty("--window-bottom", `${Math.round(pane.sill())}px`);
      const pane = createArchWindow(
        svg.current,
        wall.current,
        line.current,
        curtainWindow,
        () => setSill(),
      );
      setSill();

      function paint() {
        if (count.current) count.current.textContent = String(Math.round(shown.value * 100)).padStart(3, "0");
        // The "scale" property, not "transform": that is what the bar's scale-x-0 class sets.
        if (bar.current) bar.current.style.scale = `${shown.value} 1`;
        pane.state.open = shown.value;
        pane.draw();
      }
      paint();
      // From here on the wall is drawn by the path; the plain colour behind it can go.
      el.style.backgroundColor = "transparent";

      const lift = () => {
        if (lifted) return;
        lifted = true;
        gsap
          .timeline({
            onComplete: () => {
              html.classList.remove("is-loading");
            },
          })
          .to(shown, { value: 1, duration: 0.45, ease: "power1.out", onUpdate: paint })
          .to("[data-curtain-text]", { yPercent: -160, autoAlpha: 0, duration: 0.65, ease: "power3.in", stagger: 0.05 }, "+=0.1")
          .to("[data-curtain-rule]", { autoAlpha: 0, duration: 0.45 }, "<")
          .add(() => {
            window.dispatchEvent(new Event(READY_EVENT));
          }, "-=0.2")
          // The window grows until you have walked through it.
          // (The hero's picture, held small behind the window, grows with it: lib/entrance.ts.)
          .to(
            pane.state,
            {
              grow: pane.gone(),
              duration: 1.6,
              ease: "power3.inOut",
              onUpdate: () => {
                pane.draw();
                reportWindowGrow(pane.state.grow);
              },
            },
            "<",
          );
      };

      // The words stay hidden (see ".curtain [data-curtain-text]" in globals.css) until the
      // display font has arrived, so the name is never shown in a stand-in font and then
      // redrawn in the real one. `wordsIn` is when they came on.
      let wordsIn = 0;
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

      // The number eases towards the real progress, so it never jumps (and neither does the window).
      const tick = () => {
        if (lifted) return;
        shown.value += (target - shown.value) * 0.055;
        paint();
        const now = performance.now();
        const read = wordsIn > 0 && (now - wordsIn) / 1000 > MIN;
        if ((target >= 1 && shown.value > 0.95 && read) || (now - started) / 1000 > MAX) lift();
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
        pane.destroy();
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
      {/* The wall, with the window cut out of it, and the line round the window. */}
      <svg ref={svg} className="pointer-events-none absolute inset-0 h-full w-full">
        <path ref={wall} fillRule="evenodd" className="fill-ember" />
        <path
          ref={line}
          data-curtain-rule
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.55"
          strokeDasharray="1"
          strokeDashoffset="1"
        />
      </svg>

      <div className="label relative -my-2 overflow-hidden py-2">
        <span data-curtain-text className="block">
          Salvadoran Restaurant
        </span>
      </div>

      {/* The name, under the window. The mask is padded so it hides the text sliding in
          without cutting the tails of letters like "g". */}
      <div className="absolute inset-x-0 top-[calc(var(--window-bottom,62%)+clamp(1rem,3.5vh,2.25rem))] overflow-hidden px-[var(--gutter)] py-[0.2em] text-center text-[clamp(2.1rem,min(6vw,9vh),5.25rem)]">
        <p data-curtain-text className="display">
          Paseo San Miguel
        </p>
      </div>

      <div className="relative">
        <div className="-my-3 flex items-end justify-between overflow-hidden py-3">
          <span data-curtain-text className="label block">
            Los Angeles
          </span>
          <span data-curtain-text ref={count} className="display block text-[clamp(2rem,4vw,3.5rem)] tabular-nums">
            000
          </span>
        </div>
        <span data-curtain-rule className="mt-4 block h-px w-full bg-paper/30">
          <span ref={bar} className="block h-full origin-left scale-x-0 bg-paper" />
        </span>
      </div>
    </div>
  );
}
