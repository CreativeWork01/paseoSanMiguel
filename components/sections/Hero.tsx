"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ, whenReady, reportHeroProgress } from "@/lib/gsap";
import { createSequence, firstPass, slowConnection } from "@/lib/sequence";
import { holdInWindow } from "@/lib/entrance";
import frames from "@/content/frames.generated.json";
import { business } from "@/content/business";

type FrameSet = {
  name: keyof typeof frames.sets;
  count: number;
  width: number;
  height: number;
  /** Where in the video (0–1) each frame comes from. */
  times: number[];
};

/**
 * Which image sequence this screen gets (see scripts/extract-frames.mjs): phones held
 * upright get the one cut for them; big or high-density screens get full resolution,
 * unless the connection is slow or the visitor asked the browser to save data.
 */
function pickSet(): FrameSet {
  const upright = window.innerWidth / window.innerHeight < 0.8;
  const pixels = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
  const name = upright ? "mobile" : pixels > 1800 && !slowConnection() ? "large" : "desktop";
  return { name, ...frames.sets[name] };
}

const frameUrl = (set: FrameSet, index: number) =>
  `/frames/${set.name}/${String(index + 1).padStart(4, "0")}.webp?v=${frames.version}`;

/**
 * The opening: the camera walks from across the street, through the door, to the counter.
 * It is the client's video turned into an image sequence and drawn on a canvas, one frame
 * per scroll position, so it plays forwards scrolling down and backwards scrolling up.
 * The section is 4.6 screens tall; the picture stays stuck to the screen for all of it.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const el = canvas.current;
      const section = root.current;
      if (!el || !section) return;

      const set = pickSet();
      const sequence = createSequence(el, { count: set.count, url: (index) => frameUrl(set, index) });
      if (!sequence) return;
      let cancelled = false;

      // The loading curtain lifts once the first, coarse pass of frames is in.
      const needed = firstPass(set.count);
      sequence.load((done) => reportHeroProgress(done / needed));

      const mm = gsap.matchMedia();

      mm.add(MQ.reduced, () => {
        // No scrubbing: the opening frame, the headline, nothing else moves.
        reportHeroProgress(1);
      });

      mm.add(MQ.motion, () => {
        // Captions are timed against the picture (moments of the video), not against the
        // scroll bar: frames are spaced by motion, so the two are no longer the same thing.
        const at = (moment: number) => {
          const index = set.times.findIndex((time) => time >= moment);
          return (index < 0 ? set.count - 1 : index) / (set.count - 1);
        };
        // In the video: the street until 0.25, the door from 0.29 to 0.45, the counter from 0.6.
        const doorIn = at(0.29);
        const doorOut = Math.max(at(0.44), doorIn + 0.14);
        // The last caption needs room to be read before the section ends.
        const counterIn = Math.min(Math.max(at(0.6), doorOut + 0.1), 0.74);

        // ── One timeline for the whole walk, tied to the scroll position ──
        const walk = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.7,
            onUpdate: (self) => {
              const step = self.progress < doorIn - 0.02 ? 0 : self.progress < counterIn - 0.04 ? 1 : 2;
              section.dataset.step = String(step);
            },
          },
        });

        walk
          .to(sequence.state, { frame: set.count - 1, duration: 1, onUpdate: () => sequence.draw() }, 0)
          // 1 · The street: the name, then it lifts away as the camera starts to move.
          // Captions never slide off: each one goes out of focus as the next comes into it.
          .to("[data-hero-a]", { autoAlpha: 0, yPercent: -8, filter: "blur(18px)", duration: 0.1 }, Math.min(at(0.1), doorIn - 0.14))
          .to("[data-hero-cue]", { autoAlpha: 0, duration: 0.04 }, 0.02)
          // 2 · The door.
          .fromTo(
            "[data-hero-b]",
            { autoAlpha: 0, scale: 1.08, filter: "blur(20px)" },
            { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.08 },
            doorIn,
          )
          .to("[data-hero-b]", { autoAlpha: 0, scale: 0.95, filter: "blur(20px)", duration: 0.08 }, doorOut)
          // 3 · The counter: the room dims a little so the words read.
          .fromTo("[data-hero-shade]", { opacity: 0 }, { opacity: 1, duration: 0.12 }, counterIn - 0.05)
          .fromTo(
            "[data-hero-c]",
            { autoAlpha: 0, scale: 1.08, filter: "blur(20px)" },
            { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.1 },
            counterIn,
          );

        // Leaving: the room goes soft and drifts closer, but only once the walk is over and
        // the next section is melting over it. Until then the picture stays sharp.
        gsap.to("[data-hero-picture]", {
          filter: "blur(18px)",
          scale: 1.1,
          ease: "none",
          scrollTrigger: { trigger: section, start: "bottom bottom", end: "bottom top", scrub: true },
        });

        // ── Entrance, once the curtain lifts: the name comes into focus, word by word ──
        // The words are separate elements in the markup and are animated as they are. (The
        // title is not re-split into lines by script: that changed how it wrapped while the
        // animation ran, and it jumped back when the animation ended.)
        gsap.set("[data-hero-a]", { autoAlpha: 1 });
        // Behind the loading curtain the street is held small, so the whole house stands in
        // the curtain's window; it grows back to full size with the window (lib/entrance.ts).
        const release = document.documentElement.classList.contains("is-loading") ? holdInWindow(el) : () => {};
        const cancel = whenReady(() => {
          document.fonts.ready.then(() => {
            if (cancelled) return;
            gsap
              .timeline()
              .from("[data-hero-word]", { y: 70, autoAlpha: 0, filter: "blur(20px)", duration: 1.6, ease: "power3.out", stagger: 0.14, clearProps: "filter,transform" }, 0.15)
              .from("[data-hero-fade]", { autoAlpha: 0, y: 20, filter: "blur(12px)", duration: 1.2, stagger: 0.1, clearProps: "filter" }, 0.6);
          });
        });

        return () => {
          cancel();
          release();
          delete section.dataset.step;
        };
      });

      return () => {
        cancelled = true;
        sequence.destroy();
      };
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      data-step="0"
      data-air="none"
      aria-label={`${business.name}: a walk from the street to the counter`}
      className="relative h-[460lvh] bg-ember text-paper motion-reduce:h-auto"
    >
      <div
        className="sticky top-0 h-lvh overflow-hidden bg-cover bg-center motion-reduce:relative"
        style={{ backgroundImage: `url(${frames.placeholder})` }}
      >
        <div data-hero-picture className="absolute inset-0 will-change-[filter,transform]">
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        </div>

        {/* Shade: always a little at the top (header) and bottom (headline); more at the counter. */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/50 via-transparent to-ink/75" />
        <div data-hero-shade className="pointer-events-none absolute inset-0 bg-ink/55 opacity-0" />

        {/* Everything readable sits inside the small viewport, clear of the phone's toolbars. */}
        <div className="absolute inset-x-0 top-0 h-svh">
          {/* 1 · The street */}
          <div data-hero-a className="wrap absolute inset-x-0 bottom-0 pb-[clamp(1.75rem,5vh,4rem)]">
            <p data-hero-fade className="label mb-5 flex items-center gap-3">
              <span className="inline-block h-px w-10 bg-current" />
              Salvadoran kitchen · Los Angeles
            </p>
            {/* Two lines on a phone, one line from a tablet up. */}
            <h1 className="display text-[length:var(--text-display)]">
              <span data-hero-word className="block md:inline-block">
                Paseo
              </span>{" "}
              <span data-hero-word className="block whitespace-nowrap md:inline-block">
                San Miguel
              </span>
            </h1>
            <div className="mt-[clamp(1.25rem,3vw,2.5rem)] flex items-end justify-between gap-8">
              <p data-hero-fade className="max-w-[30rem] text-[length:var(--text-lede)] text-paper/90">
                Authentic Salvadoran cooking behind the brick arches on Martin Luther King Jr. Blvd. Open every day,
                9&nbsp;to&nbsp;9.
              </p>
              <p data-hero-fade data-hero-cue className="label hidden shrink-0 items-center gap-4 md:flex motion-reduce:hidden">
                Scroll to walk in
                <span className="relative block h-14 w-px overflow-hidden bg-paper/25">
                  <span className="cue-line absolute inset-0 bg-paper" />
                </span>
              </p>
            </div>
          </div>

          {/* 2 · The door */}
          <div
            data-hero-b
            className="wrap invisible absolute inset-0 flex flex-col items-center justify-center text-center motion-reduce:hidden"
          >
            {/* A soft shadow behind the words: the brick behind them is busy. */}
            <span className="pointer-events-none absolute left-1/2 top-1/2 h-[min(34rem,70%)] w-[min(72rem,120%)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(32_23_20/0.62),transparent)]" />
            <p className="label relative mb-5">{business.address.street}</p>
            <p className="display relative text-[length:var(--text-title)]">
              The door <em className="font-light">is open.</em>
            </p>
          </div>

          {/* 3 · The counter */}
          <div
            data-hero-c
            className="wrap invisible absolute inset-0 flex flex-col items-center justify-center text-center motion-reduce:hidden"
          >
            <p className="label mb-5">
              {business.hours.days} · {business.hours.label}
            </p>
            <p className="display max-w-[14ch] text-[length:var(--text-title)]">
              Come on in. <em className="font-light">Pupusas are on the griddle.</em>
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <a
                href="#menu"
                data-magnetic
                className="btn label rounded-full bg-paper px-7 py-4 text-ink [--btn-fill:var(--clay)] [--btn-ink:var(--ink)]"
              >
                See the menu
              </a>
              <a
                href={business.directions}
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                className="btn label rounded-full border border-paper/60 px-7 py-4 [--btn-fill:var(--paper)] [--btn-ink:var(--ink)]"
              >
                Get directions
              </a>
            </div>
          </div>

          {/* Where we are in the walk */}
          <ol
            aria-hidden="true"
            className="hero-steps label absolute right-[var(--gutter)] top-1/2 hidden -translate-y-1/2 space-y-3 text-right lg:block motion-reduce:hidden"
          >
            <li>01 · The street</li>
            <li>02 · The door</li>
            <li>03 · The counter</li>
          </ol>
        </div>
      </div>
    </section>
  );
}
