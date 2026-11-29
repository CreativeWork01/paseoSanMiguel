"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, MQ } from "@/lib/gsap";
import { createSequence, slowConnection } from "@/lib/sequence";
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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * A walk through the dining room, played by the scroll like the hero. The video is upright
 * (9:16), so it is laid out two ways:
 *
 *  - Screens wider than tall ("wide"): the video stands in an arch in the middle. The same
 *    frame, a few dozen pixels across and heavily blurred, fills the screen behind it, so
 *    the room's light spills to both sides instead of leaving them empty. The captions sit
 *    left and right of the arch.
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
        url: (index) => `/frames/${set.name}/${String(index + 1).padStart(4, "0")}.webp`,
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
      mm.add(MQ.motion, () => {
        const one = (selector: string) => section.querySelector<HTMLElement>(selector);
        const inner = one("[data-inside-inner]");
        const frame = one("[data-inside-frame]");
        const sides = gsap.utils.toArray<HTMLElement>("[data-inside-side]");
        const wide = window.matchMedia(MQ.wide);
        const blur = (px: number) => (px > 0.05 ? `blur(${px.toFixed(2)}px)` : "none");

        // Captions are timed against the picture (moments of the video), not against the
        // scroll bar: frames are spaced by motion, so the two are not the same thing.
        const at = (moment: number) => {
          const index = set.times.findIndex((time) => time >= moment);
          return (index < 0 ? set.count - 1 : index) / (set.count - 1);
        };
        const second = clamp(at(steps[1].moment), 0.26, 0.42);
        // The last caption needs room to be read before the section ends.
        const third = clamp(at(steps[2].moment), second + 0.24, 0.74);
        const marks = [0, second, third];

        // ── The walk: one timeline for the whole section, tied to the scroll position ──
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.7,
            onUpdate: (self) => {
              section.dataset.step = String(self.progress < second - 0.01 ? 0 : self.progress < third - 0.01 ? 1 : 2);
            },
          },
        });
        timeline
          .to(sequence.state, { frame: set.count - 1, duration: 1, onUpdate: () => sequence.draw() }, 0)
          .fromTo("[data-inside-bar]", { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
        // Each caption goes out of focus as the next one comes into it.
        for (let i = 1; i < steps.length; i++) {
          timeline
            .to(`[data-inside-step="${i - 1}"]`, { autoAlpha: 0, y: -14, filter: "blur(14px)", duration: 0.045 }, marks[i] - 0.035)
            .fromTo(
              `[data-inside-step="${i}"]`,
              { autoAlpha: 0, y: 14, filter: "blur(14px)" },
              { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.06 },
              marks[i] + 0.01,
            );
        }

        // ── Arriving: while the section rises, the lens finds the room. The arch grows to
        //    its place (upright: the picture settles back from a little too close), and the
        //    words come into focus with it. All of it is done just before the section locks. ──
        const arrive = (self: ScrollTrigger) => {
          const soft = (1 - Math.min(1, self.progress / 0.92)) ** 2;
          gsap.set(frame, {
            scale: wide.matches ? 1 - 0.16 * soft : 1 + 0.14 * soft,
            y: wide.matches ? 70 * soft : 0,
            filter: blur(18 * soft),
          });
          gsap.set(sides, { opacity: 1 - soft, y: 40 * soft, filter: blur(10 * soft) });
          gsap.set(glow.current, { opacity: 1 - soft });
        };
        const arriving = ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "top top",
          onUpdate: arrive,
          onRefresh: arrive,
        });

        // ── Leaving: the walk is over. The room dims into the wall colour while the picture
        //    goes soft and drifts closer, and the photographs come up from below. ──
        const leave = (self: ScrollTrigger) => {
          const gone = self.progress;
          gsap.set(inner, { opacity: 1 - 0.85 * gone });
          gsap.set(el, { scale: 1 + 0.1 * gone, filter: blur(14 * gone) });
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
          gsap.set([inner, frame, el, glow.current, ...sides], { clearProps: "all" });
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
      aria-labelledby="inside-title"
      className="relative h-[340lvh] bg-ember text-paper motion-reduce:h-auto"
    >
      <div className="sticky top-0 h-lvh overflow-hidden motion-reduce:relative motion-reduce:h-auto">
        <div data-inside-inner className="absolute inset-0 motion-reduce:relative">
          {/* The glow: the frame being shown, tiny and blurred, filling the screen behind the arch. */}
          <canvas
            ref={glow}
            aria-hidden="true"
            className="absolute inset-0 hidden h-full w-full scale-[1.3] blur-3xl saturate-[1.3] wide:block"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-ember/45 wide:block" />
          {/* It fades out to the section's own colour at the top and bottom, so there is no seam. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_bottom,var(--ember),transparent_26%,transparent_74%,var(--ember))] wide:block"
          />

          {/* Words are kept inside the small viewport, clear of a phone's toolbars. */}
          <div className="wrap flex h-svh flex-col justify-end gap-5 pb-[clamp(2rem,6vh,4rem)] motion-reduce:h-auto motion-reduce:min-h-svh motion-reduce:pt-[60svh] wide:grid wide:h-lvh wide:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] wide:items-center wide:gap-x-[clamp(1.5rem,5vw,6rem)] wide:pb-0 wide:motion-reduce:py-24">
            <div data-inside-side className="relative z-10 wide:justify-self-end wide:text-right">
              <p className="label mb-4 text-clay wide:mb-7">Adentro</p>
              <h2 id="inside-title" className="sr-only">
                Inside the dining room
              </h2>
              <div className="grid gap-3 wide:justify-items-end">
                {steps.map((step, index) => (
                  <h3
                    key={step.name}
                    data-inside-step={index}
                    className={`display text-[clamp(2.5rem,11vw,4.5rem)] wide:max-w-[11ch] wide:text-[clamp(1.9rem,3.7vw,5rem)] ${STACK} ${index ? LATER : ""}`}
                  >
                    {step.title} <em className="block">{step.accent}</em>
                  </h3>
                ))}
              </div>
            </div>

            <div
              data-inside-frame
              className="absolute inset-0 [--tall:min(80lvh,64rem,53.33vw)] will-change-transform wide:relative wide:inset-auto wide:arch wide:border wide:border-paper/25 wide:p-[clamp(0.4rem,0.6vw,0.7rem)]"
            >
              <div
                className="relative h-full w-full overflow-hidden bg-cover bg-center wide:arch wide:h-[var(--tall)] wide:w-[calc(var(--tall)*0.5625)]"
                style={{ backgroundImage: `url(${walk.placeholder})` }}
              >
                <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
                {/* Upright screens: the picture melts into the section above, and darkens under the words. */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-ember to-transparent wide:hidden" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-ember via-ember/65 to-transparent wide:hidden" />
              </div>
            </div>

            <div data-inside-side className="relative z-10">
              <ol aria-hidden="true" className="hero-steps label mb-9 hidden space-y-3 motion-reduce:hidden wide:block">
                {steps.map((step, index) => (
                  <li key={step.name}>
                    0{index + 1} · {step.name}
                  </li>
                ))}
              </ol>
              <div className="grid gap-3">
                {steps.map((step, index) => (
                  <p
                    key={step.name}
                    data-inside-step={index}
                    className={`max-w-[26rem] text-[length:var(--text-lede)] text-paper/85 ${STACK} ${index ? LATER : ""}`}
                  >
                    {step.text}
                  </p>
                ))}
              </div>
              {/* How far along the walk we are. */}
              <span aria-hidden="true" className="mt-6 block h-px w-full max-w-[26rem] bg-paper/20 motion-reduce:hidden wide:mt-9">
                <span data-inside-bar className="block h-full origin-left bg-clay" style={{ transform: "scaleX(0)" }} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
