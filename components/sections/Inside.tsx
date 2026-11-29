"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, MQ } from "@/lib/gsap";
import { createSequence, slowConnection } from "@/lib/sequence";
import { createArchWindow } from "@/lib/archWindow";
import walk from "@/content/inside.generated.json";

type WalkSet = {
  name: keyof typeof walk.sets;
  count: number;
  /** Where in the video (0–1) each frame comes from. */
  times: number[];
};

/** The sharper set where the picture is drawn tall (phones, big screens), the lighter one elsewhere. */
function pickSet(canvas: HTMLCanvasElement): WalkSet {
  const pixels = canvas.clientHeight * Math.min(window.devicePixelRatio || 1, 2);
  const name = pixels > 1100 && !slowConnection() ? "inside" : "inside-small";
  return { name, ...walk.sets[name] };
}

/** The three things the camera passes, and the moment of the video (0–1) each one arrives. */
const steps = [
  {
    name: "The booths",
    moment: 0,
    title: "A booth",
    accent: "by the brick.",
    text: "Deep wooden booths run along the brick wall, under a ceiling dotted with warm lights. Slide in.",
  },
  {
    name: "The arches",
    moment: 0.4,
    title: "Arches",
    accent: "for windows.",
    text: "The arches you saw from the street, now from the inside. Toward evening the glass turns blue and the brick turns warmer.",
  },
  {
    name: "The long room",
    moment: 0.72,
    title: "Room for",
    accent: "the whole family.",
    text: "Rows of tables down the length of the house, with the counter along the right. Bring everyone.",
  },
];

/** With motion, the three captions share one spot and take turns; without it, they are a list. */
const STACK = "motion-safe:[.js_&]:[grid-area:1/1]";
const LATER = "motion-safe:[.js_&]:invisible";
/** A line of a caption title sits in a mask and slides up into it (padded, so tails of letters are not cut). */
const MASK = "block overflow-hidden px-[0.08em] py-[0.14em] -mx-[0.08em] -my-[0.14em]";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** How much of the section's scroll is spent going in through the window, before the walk through the room. */
const WALL = 0.2;

/**
 * A walk through the dining room, played by the scroll like the hero. The video is upright
 * (9:16), so it is laid out two ways:
 *
 *  - Screens wider than tall ("wide"): the video is a slab the full height of the screen,
 *    flush against its left edge, with nothing around it: no frame, no margin. Everything
 *    else happens on the dark wall to its right. The section opens with one word across
 *    both halves; then the three captions take turns, each title sliding up out of a mask
 *    while a large numeral rolls over like a counter. A line down the edge of the video and
 *    three short ones under the words show how far along the walk is.
 *  - Upright screens: the video fills the screen, which is the shape it was shot for, and
 *    the captions sit over its lower part.
 *
 * The frames are only fetched as the visitor gets near, so they never compete with the hero.
 */
export function Inside() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      const el = canvas.current;
      if (!section || !el) return;

      const set = pickSet(el);
      const sequence = createSequence(el, {
        count: set.count,
        url: (index) => `/frames/${set.name}/${String(index + 1).padStart(4, "0")}.webp?v=${walk.version}`,
        glow: glow.current,
        still: window.matchMedia(MQ.reduced).matches,
      });
      if (!sequence) return;

      const near = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          sequence.load();
          near.disconnect();
        },
        { rootMargin: "250% 0px" },
      );
      near.observe(section);

      const mm = gsap.matchMedia();
      // Built again whenever the screen changes between wide and upright: the two layouts
      // are choreographed differently.
      mm.add({ motion: MQ.motion, wide: MQ.wide }, (context) => {
        const { motion, wide } = context.conditions as { motion: boolean; wide: boolean };
        if (!motion) return;

        const one = (selector: string) => section.querySelector<HTMLElement>(selector);
        const inner = one("[data-inside-inner]");
        const frame = one("[data-inside-frame]");
        const copy = one("[data-inside-copy]");
        const word = one("[data-inside-word]");
        const entry = section.querySelector<SVGSVGElement>("[data-inside-entry]");
        const wallPath = section.querySelector<SVGPathElement>("[data-inside-wall]");
        const linePath = section.querySelector<SVGPathElement>("[data-inside-line-round]");
        const blur = (px: number) => (px > 0.05 ? `blur(${px.toFixed(2)}px)` : "none");

        // ── The way in: the same gesture as the loading curtain (see lib/archWindow.ts).
        //    The section rises as a dark wall with an arched window in it, in front of the
        //    video; the window opens from its sill while the section climbs, and once the
        //    section fills the screen the window grows until you are in the room. ──
        gsap.set(entry, { display: "block" });
        const wall =
          entry && wallPath
            ? createArchWindow(entry, wallPath, linePath, (width, height) => {
                // Wide: the window is in front of the slab of video. Upright: in the middle.
                const slab = wide && frame ? frame.offsetWidth : width;
                return { x: slab / 2, y: height * 0.5, half: Math.min(slab * 0.3, height * 0.16) };
              })
            : null;

        // Captions are timed against the picture (moments of the video), not against the
        // scroll bar: frames are spaced by motion, so the two are not the same thing.
        const at = (moment: number) => {
          const index = set.times.findIndex((time) => time >= moment);
          return (index < 0 ? set.count - 1 : index) / (set.count - 1);
        };
        const second = clamp(at(steps[1].moment), 0.3, 0.42);
        // The last caption needs room to be read before the section ends.
        const third = clamp(at(steps[2].moment), second + 0.24, 0.74);
        const marks = [0, second, third, 1];

        // ── The walk through the room, from 0 to 1. It is played by the second part of the
        //    section's scroll (see `through` below). ──
        const timeline = gsap.timeline({ defaults: { ease: "none" } });
        timeline
          .to(sequence.state, { frame: set.count - 1, duration: 1, onUpdate: () => sequence.draw() }, 0)
          .fromTo("[data-inside-rail]", { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
        // Each short line under the words fills while its part of the walk plays.
        steps.forEach((_, i) => {
          timeline.fromTo(`[data-inside-seg="${i}"]`, { scaleX: 0 }, { scaleX: 1, duration: marks[i + 1] - marks[i] }, marks[i]);
        });

        const lines = (i: number) => `[data-inside-step="${i}"] [data-inside-line]`;
        const text = (i: number) => `[data-inside-step="${i}"] [data-inside-text]`;

        if (wide) {
          // The opening word is wiped away upwards; the first caption and the numeral
          // come up in its place.
          timeline
            .fromTo(
              word,
              { clipPath: "inset(-20% -10% -20% -10%)", yPercent: 0 },
              { clipPath: "inset(-20% -10% 120% -10%)", yPercent: -22, duration: 0.075, ease: "power1.in" },
              0.02,
            )
            .fromTo(lines(0), { yPercent: 115 }, { yPercent: 0, duration: 0.07, stagger: 0.014, ease: "power3.out" }, 0.085)
            .fromTo(text(0), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power2.out" }, 0.115)
            .fromTo("[data-inside-count]", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: "power2.out" }, 0.085)
            .fromTo("[data-inside-nav]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.1);
        }

        // One caption leaves upwards through its mask; the next comes up from below.
        for (let i = 1; i < steps.length; i++) {
          const mark = marks[i];
          timeline
            .fromTo(lines(i - 1), { yPercent: 0 }, { yPercent: -115, duration: 0.04, stagger: 0.008, ease: "power2.in", immediateRender: false }, mark - 0.05)
            .fromTo(text(i - 1), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -14, duration: 0.035, ease: "power1.in", immediateRender: false }, mark - 0.05)
            .fromTo(`[data-inside-step="${i - 1}"]`, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.001, immediateRender: false }, mark)
            .fromTo(`[data-inside-step="${i}"]`, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, mark)
            .fromTo(lines(i), { yPercent: 115 }, { yPercent: 0, duration: 0.07, stagger: 0.014, ease: "power3.out" }, mark + 0.004)
            .fromTo(text(i), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power2.out" }, mark + 0.035)
            // The numeral rolls over to the next one.
            .to("[data-inside-digits]", { yPercent: (-100 / steps.length) * i, duration: 0.075, ease: "power2.inOut" }, mark - 0.035);
        }

        // ── The whole section, tied to the scroll position: first through the wall, then the walk. ──
        const through = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.7,
            // The window's final size depends on the screen: work it out again after a resize.
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const walked = (self.progress - WALL) / (1 - WALL);
              section.dataset.step = String(walked < second - 0.01 ? 0 : walked < third - 0.01 ? 1 : 2);
            },
          },
        });
        if (wall) {
          through
            .fromTo(linePath, { autoAlpha: 1 }, { autoAlpha: 0, duration: WALL * 0.25 }, 0)
            .fromTo(wall.state, { grow: 1 }, { grow: () => wall.gone(), duration: WALL, ease: "power2.inOut", onUpdate: wall.draw }, 0)
            .fromTo(entry, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.0005 }, WALL);
        }
        // Coming through the doorway, the room settles back from a little too close and
        // the words are there to meet you.
        through
          .fromTo(el, { scale: wide ? 1.18 : 1.12 }, { scale: 1, duration: WALL * 0.8, ease: "power2.out" }, WALL * 0.2)
          .fromTo(copy, { autoAlpha: 0 }, { autoAlpha: 1, duration: WALL * 0.3 }, WALL * 0.7);
        if (wide) {
          through.fromTo(word, { autoAlpha: 0, scale: 1.35 }, { autoAlpha: 1, scale: 1, duration: WALL * 0.42, ease: "power2.out" }, WALL * 0.58);
        }
        through.add(timeline.timeScale(1 / (1 - WALL)), WALL);

        // ── Arriving: the window opens from its sill while the section rises, and is fully
        //    open as the section locks. ──
        const arrive = (self: ScrollTrigger) => {
          if (!wall) return;
          wall.state.open = Math.min(1, Math.max(0, (self.progress - 0.12) / 0.8));
          wall.draw();
        };
        const arriving = ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "top top",
          onUpdate: arrive,
          onRefresh: arrive,
        });

        // ── Leaving: the walk is over. The room dims into the wall colour while the picture
        //    goes soft, and the photographs come up from below. ──
        const leave = (self: ScrollTrigger) => {
          const gone = self.progress;
          gsap.set(inner, { opacity: 1 - 0.85 * gone });
          gsap.set(frame, { filter: blur(14 * gone) });
        };
        const leaving = ScrollTrigger.create({
          trigger: section,
          start: "bottom bottom",
          end: "bottom 25%",
          onUpdate: leave,
          onRefresh: leave,
        });

        return () => {
          arriving.kill();
          leaving.kill();
          wall?.destroy();
          gsap.set([inner, frame, copy, word, el, glow.current, entry, linePath], { clearProps: "all" });
          section.dataset.step = "0";
        };
      });

      return () => {
        near.disconnect();
        sequence.destroy();
      };
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="house"
      data-step="0"
      data-air="embers"
      aria-labelledby="inside-title"
      className="relative h-[500lvh] bg-ember text-paper motion-reduce:h-auto"
    >
      <div className="sticky top-0 h-lvh overflow-hidden motion-reduce:relative motion-reduce:h-auto">
        <div data-inside-inner className="absolute inset-0 motion-reduce:relative wide:flex">
          {/* The light of the room on the wall beside it: the frame being shown, tiny and
              blurred, strongest next to the video and gone by the far edge of the screen. */}
          <canvas
            ref={glow}
            aria-hidden="true"
            className="absolute inset-0 hidden h-full w-full scale-[1.3] opacity-80 blur-3xl saturate-[1.25] wide:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_right,rgb(42_24_20/0.35)_30%,rgb(42_24_20/0.82)_62%,var(--ember)_96%)] wide:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_bottom,var(--ember),transparent_24%,transparent_76%,var(--ember))] wide:block"
          />

          {/* The video. Wide: a slab down the left edge, as tall as the screen. Upright: all of it. */}
          <div
            data-inside-frame
            className="absolute inset-0 will-change-transform wide:relative wide:inset-auto wide:h-lvh wide:w-[min(56.25lvh,46vw)] wide:shrink-0 wide:self-start wide:will-change-[clip-path]"
          >
            <div
              className="relative h-full w-full overflow-hidden bg-cover bg-center"
              style={{ backgroundImage: `url(${walk.placeholder})` }}
            >
              <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full will-change-transform" />
              {/* Upright screens: the picture melts into the section above, and darkens under the words. */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-ember to-transparent wide:hidden" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-ember via-ember/70 to-transparent wide:hidden" />
              {/* Wide screens: a little shade at the top, under the header. */}
              <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-[16%] bg-gradient-to-b from-ink/45 to-transparent wide:block" />
            </div>
            {/* How far along the walk we are, drawn down the edge of the video. */}
            <span aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-px bg-paper/20 motion-reduce:hidden wide:block">
              <span data-inside-rail className="block h-full w-full origin-top bg-clay" style={{ transform: "scaleY(0)" }} />
            </span>
          </div>

          {/* The words. Kept inside the small viewport, clear of a phone's toolbars. */}
          <div
            data-inside-copy
            className="wrap relative z-10 flex h-svh flex-col justify-end gap-6 pb-[clamp(2rem,6vh,4rem)] motion-reduce:h-auto motion-reduce:min-h-svh motion-reduce:pt-[60svh] wide:mx-0 wide:h-lvh wide:min-w-0 wide:max-w-none wide:flex-1 wide:justify-between wide:gap-8 wide:px-[clamp(2rem,5.5vw,7rem)] wide:pb-[clamp(2.5rem,7vh,5rem)] wide:pt-[clamp(6rem,14vh,9rem)] wide:motion-reduce:h-auto wide:motion-reduce:min-h-lvh wide:motion-reduce:pt-32"
          >
            <div className="flex items-start justify-between gap-8">
              <p className="label flex items-center gap-3 text-clay">
                <span className="inline-block h-px w-10 bg-current" />
                The dining room
              </p>
              {/* 01, 02, 03: a numeral in outline that rolls over as the captions change. */}
              <div
                data-inside-count
                aria-hidden="true"
                className="hidden items-end gap-3 motion-reduce:!hidden wide:flex"
              >
                <span className="outline-type display block h-[1.1em] overflow-hidden pr-[0.08em] text-[clamp(3.5rem,min(12vw,19lvh),13rem)] italic leading-[1.1] text-clay">
                  <span data-inside-digits className="block will-change-transform">
                    {steps.map((step, index) => (
                      <span key={step.name} className="block h-[1.1em] tabular-nums">
                        0{index + 1}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="label mb-[clamp(1rem,2.4vw,2.6rem)] text-paper/60">/ 0{steps.length}</span>
              </div>
            </div>

            <h2 id="inside-title" className="sr-only">
              Inside the dining room
            </h2>

            <div className="grid gap-12 wide:my-auto">
              {steps.map((step, index) => (
                <div key={step.name} data-inside-step={index} className={`${STACK} ${index ? LATER : ""}`}>
                  <h3 className="display text-[clamp(2.5rem,11vw,4.5rem)] wide:text-[clamp(2.25rem,min(5.8vw,10.5lvh),7.5rem)]">
                    <span className={MASK}>
                      <span data-inside-line className="block will-change-transform">
                        {step.title}
                      </span>
                    </span>
                    <span className={MASK}>
                      <em data-inside-line className="block will-change-transform">
                        {step.accent}
                      </em>
                    </span>
                  </h3>
                  <p
                    data-inside-text
                    className="mt-5 max-w-[30rem] text-[length:var(--text-lede)] text-paper/85 wide:mt-[clamp(1.25rem,3vh,2.5rem)]"
                  >
                    {step.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Where we are in the walk: three short lines, each filling during its own part. */}
            <ol data-inside-nav aria-hidden="true" className="walk-steps label grid grid-cols-3 gap-3 motion-reduce:hidden wide:gap-6">
              {steps.map((step, index) => (
                <li key={step.name}>
                  <span className="mb-3 block h-px w-full bg-paper/20">
                    <span data-inside-seg={index} className="block h-full origin-left bg-clay" style={{ transform: "scaleX(0)" }} />
                  </span>
                  0{index + 1}
                  <span className="hidden sm:inline"> · {step.name}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* The opening word, across the video and the wall beside it. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 hidden items-center justify-center pt-[12lvh] motion-reduce:!hidden wide:flex"
          >
            <p data-inside-word className="display text-[clamp(8rem,25vw,34rem)] italic leading-none will-change-transform">
              Inside
            </p>
          </div>
        </div>

        {/* The wall you come in through, with its arched window (see lib/archWindow.ts).
            Switched on by the script that drives it. */}
        <svg data-inside-entry aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 hidden h-full w-full text-paper">
          <path data-inside-wall fillRule="evenodd" className="fill-ember" />
          <path
            data-inside-line-round
            pathLength={1}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.55"
            strokeDasharray="1"
            strokeDashoffset="1"
          />
        </svg>
      </div>
    </section>
  );
}
