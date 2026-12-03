"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP, MQ } from "@/lib/gsap";
import { createSequence, slowConnection, type Sequence } from "@/lib/sequence";
import { getLenis } from "@/lib/lenis";
import { dishes, dishFrames } from "@/content/dishes";
import { menu } from "@/content/menu";
import { Ticker } from "@/components/ui/Ticker";

type SetName = keyof typeof dishFrames.sets;

/** How much scroll each dish is given, in screen heights. */
const SCROLL = 135;

/** With motion the dishes share one spot and take turns. */
const STACK = "[grid-area:1/1]";
/** A line of a title sits in a mask and slides up into it (padded, so tails of letters are not cut). */
const MASK = "block overflow-hidden px-[0.08em] pb-[0.2em] pt-[0.12em] -mx-[0.08em] -mb-[0.2em] -mt-[0.12em]";

const number = (index: number) => String(index + 1).padStart(2, "0");

/**
 * The table. What comes after the walk in from the street (the hero): you have sat down,
 * and seven dishes are put together in front of you, one after another.
 *
 * Each dish is a short video of an empty plate being filled, turned into frames
 * (scripts/extract-dishes.mjs) and played by the scroll: scroll down and the beans, the
 * rice, the fish land; scroll up and they leave again. The pictures were given a
 * background of exactly the page's colour, so there is no picture to see, only a plate
 * standing on the page.
 *
 * The stage holds still while the page scrolls under it. One timeline runs all of it:
 *
 *  - a plate comes up from below, empty, and stops;
 *  - it fills, and the name of each thing lights up in the list as it lands (the list is
 *    timed against the video, not against the scroll bar);
 *  - it goes on up and out, and the next one arrives behind it.
 *
 * Frames are only fetched for the dish on screen and its neighbours. With reduced motion,
 * or without script, the same seven dishes are a plain grid of pictures and words.
 */
export function Dishes() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const track = section.querySelector<HTMLElement>("[data-dishes]");
        const stage = section.querySelector<HTMLElement>("[data-dishes-stage]");
        const plates = gsap.utils.toArray<HTMLElement>("[data-plate]");
        if (!track || !stage || plates.length !== dishes.length) return;

        // The sharper set where the plates are drawn large, the lighter one elsewhere.
        const drawn = Math.max(...plates.map((plate) => plate.offsetWidth)) * Math.min(window.devicePixelRatio || 1, 2);
        const set: SetName = drawn > 1150 && !slowConnection() ? "large" : "small";

        const made = dishes.map((dish, index) => {
          const canvas = plates[index].querySelector("canvas");
          return canvas
            ? createSequence(canvas, {
                count: dishFrames.dishes[dish.id].counts[set],
                url: (frame) => `/frames/dishes/${dish.id}/${set}/${String(frame + 1).padStart(4, "0")}.webp?v=${dishFrames.version}`,
                opaque: false,
                maxWidth: dishFrames.sets[set].width,
              })
            : null;
        });
        if (made.some((sequence) => !sequence)) {
          made.forEach((sequence) => sequence?.destroy());
          return;
        }
        const sequences = made as Sequence[];

        const last = dishes.length - 1;
        /** Fetches the frames of a dish and of the ones either side of it. */
        const near = (index: number) => {
          for (const k of [index, index + 1, index - 1]) sequences[Math.min(last, Math.max(0, k))].load();
        };

        // Only once the scroll has rested on a dish for a moment: someone passing straight
        // through to the menu should not be sent seven dishes' worth of pictures.
        let resting = -1;
        let wait: gsap.core.Tween | null = null;
        const settle = (index: number) => {
          if (index === resting) return;
          resting = index;
          wait?.kill();
          wait = gsap.delayedCall(0.18, () => near(index));
        };

        /** Far enough to carry a plate off the screen. */
        const away = () => stage.offsetHeight * 1.1;

        // ── One timeline for all seven. Its clock counts dishes: dish 2 is on from 2 to 3. ──
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: track,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8,
            // How far a plate travels depends on the height of the screen.
            invalidateOnRefresh: true,
            onUpdate: (self) => settle(Math.floor(self.progress * dishes.length)),
          },
        });

        dishes.forEach((dish, i) => {
          const plate = plates[i];
          const sequence = sequences[i];
          const times = dishFrames.dishes[dish.id].times[set];
          const count = times.length;
          const article = `[data-dish="${i}"]`;
          const lines = `${article} [data-dish-line]`;
          const text = `${article} [data-dish-text]`;
          /** The part of this dish's turn in which the plate fills. */
          const from = i + (i ? 0.1 : 0.03);
          const to = i + 0.8;

          // The plate arrives from below (the first one is simply there)…
          if (i) {
            timeline.fromTo(
              plate,
              { y: away, scale: 0.86, rotation: 5 },
              { y: 0, scale: 1, rotation: 0, duration: 0.15, ease: "power2.out" },
              i - 0.05,
            );
          }
          // …fills…
          timeline.to(sequence.state, { frame: count - 1, duration: to - from, onUpdate: () => sequence.draw() }, from);
          // …and goes on up and out (the last one leaves with the page).
          if (i < last) {
            timeline.to(plate, { y: () => -away(), scale: 0.9, rotation: -4, duration: 0.15, ease: "power2.in" }, i + 0.92);
          }

          // Each name in the list lights up as its ingredient lands: `at` is a second of the
          // video, and frames are spaced by motion, so it is looked up among the frames.
          dish.steps.forEach((step, k) => {
            const frame = times.findIndex((time) => time >= step.at);
            const landed = (frame < 0 ? count - 1 : frame) / (count - 1);
            timeline.fromTo(
              `${article} [data-dish-step="${k}"]`,
              { opacity: 0.3, "--landed": 0.5 },
              { opacity: 1, "--landed": 1, duration: 0.03, ease: "power2.out" },
              from + (to - from) * landed,
            );
          });

          // The words: one dish leaves upwards through its masks, the next comes up from below.
          // They are out of the way before the plates change, and back once the new one has landed.
          if (i) {
            timeline.fromTo(article, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, i - 0.004);
            // One tween for each line, not one staggered group: of a group, only the first
            // would be put in its starting place ahead of time.
            section.querySelectorAll(lines).forEach((line, n) => {
              timeline.fromTo(line, { yPercent: 118 }, { yPercent: 0, duration: 0.07, ease: "power3.out" }, i + 0.035 + n * 0.012);
            });
            section.querySelectorAll(text).forEach((block, n) => {
              timeline.fromTo(block, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power2.out" }, i + 0.06 + n * 0.01);
            });
          }
          if (i < last) {
            timeline
              .fromTo(lines, { yPercent: 0 }, { yPercent: -118, duration: 0.045, stagger: 0.008, ease: "power2.in", immediateRender: false }, i + 0.89)
              .fromTo(text, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -12, duration: 0.04, ease: "power1.in", immediateRender: false }, i + 0.89)
              .fromTo(article, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.001, immediateRender: false }, i + 0.994);
          }

          // The row of marks under the stage: this dish's line fills during its turn.
          const mark = `[data-dish-mark="${i}"]`;
          timeline.fromTo(`${mark} [data-dish-bar]`, { scaleX: 0 }, { scaleX: 1, duration: 1 }, i);
          if (i) timeline.fromTo(mark, { opacity: 0.4 }, { opacity: 1, duration: 0.02 }, i);
          if (i < last) timeline.to(mark, { opacity: 0.4, duration: 0.02 }, i + 0.98);
        });

        // ── Arriving: the first plate is set down as the stage rises into view. ──
        const first = plates[0].querySelector("canvas");
        const arriving = gsap.fromTo(
          first,
          { scale: 0.78, yPercent: 10 },
          {
            scale: 1,
            yPercent: 0,
            ease: "power1.out",
            scrollTrigger: { trigger: track, start: "top bottom", end: "top top", scrub: true },
          },
        );

        // The first frames are fetched as the visitor gets near, so they never compete with the hero.
        const approaching = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            near(Math.floor((timeline.scrollTrigger?.progress ?? 0) * dishes.length));
            approaching.disconnect();
          },
          { rootMargin: "200% 0px" },
        );
        approaching.observe(track);

        // The marks are also the way round: a click goes to that dish, already filled.
        const marks = gsap.utils.toArray<HTMLButtonElement>("[data-dish-mark]");
        const go = (event: Event) => {
          const index = Number((event.currentTarget as HTMLElement).dataset.dishMark);
          const trigger = timeline.scrollTrigger;
          if (!trigger) return;
          const top = trigger.start + ((index + 0.85) / dishes.length) * (trigger.end - trigger.start);
          const lenis = getLenis();
          if (lenis) lenis.scrollTo(top, { duration: 1.6 });
          else window.scrollTo({ top });
        };
        marks.forEach((mark) => mark.addEventListener("click", go));

        return () => {
          wait?.kill();
          approaching.disconnect();
          arriving.scrollTrigger?.kill();
          marks.forEach((mark) => mark.removeEventListener("click", go));
          sequences.forEach((sequence) => sequence.destroy());
          // Nothing is cleared by hand here: leaving this media query puts every element back
          // as it was. (And a plate's own style carries the numbers that place it: see .dish-plate.)
        };
      });

      // The page below has moved: the stage is tall with motion and a grid without.
      ScrollTrigger.refresh();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="table" aria-labelledby="table-title" className="relative bg-paper text-ink">
      {/* What the kitchen makes, going by under the film. (The top of this section lies under
          the film's rounded corners: see app/page.tsx.) */}
      <Ticker
        words={menu.map((section) => section.spanish)}
        className="border-b border-ink/10 pb-[clamp(1rem,1.6vw,1.5rem)] pt-[calc(clamp(1.5rem,4vw,4rem)+clamp(1rem,1.6vw,1.5rem))] font-display text-[clamp(1.5rem,2.1vw,2.1rem)] italic leading-none text-ink/80"
      />

      {/* Before the stage: what is about to happen. */}
      <div className="wrap pb-[clamp(3rem,6vw,6rem)] pt-[clamp(5rem,10vw,10.5rem)]">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <div>
            <p data-reveal className="label mb-6 flex items-center gap-3 text-brick">
              <span className="inline-block h-px w-10 bg-current" />
              From the kitchen · Made to order
            </p>
            <h2 id="table-title" data-split className="display text-[clamp(3.4rem,min(10vw,20vh),12rem)]">
              Your table <em>is ready.</em>
            </h2>
          </div>
          <div data-build="right" className="max-w-[26rem]">
            <p className="text-[length:var(--text-lede)] text-ink/75">
              Seven dishes from the kitchen, put together in front of you. Keep scrolling: every plate fills as you go,
              and empties again if you go back.
            </p>
            <p className="label mt-6 flex flex-wrap gap-x-5 gap-y-2 text-ink/55">
              <span>Pupusas · 02</span>
              <span>Platos · 02</span>
              <span>Sopas · 03</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── With motion: the stage. ── */}
      <div
        data-dishes
        className="relative hidden motion-safe:[.js_&]:block"
        style={{ height: `${dishes.length * SCROLL}lvh` }}
      >
        <div data-dishes-stage className="sticky top-0 h-lvh overflow-hidden">
          {/* The plates. All in the same spot; they take turns (see the timeline above). */}
          {dishes.map((dish, index) => (
            <div
              key={dish.id}
              data-plate={index}
              aria-hidden="true"
              className="dish-plate will-change-transform"
              style={
                {
                  "--w": dish.subject.width,
                  "--cx": dish.subject.x,
                  "--cy": dish.subject.y,
                  "--top": `${dish.subject.top * 100}%`,
                  // The sides fade over whatever the plate leaves free, within reason.
                  "--side": `${Math.min(16, Math.max(5, (1 - dish.subject.width) * 50 - 5)).toFixed(1)}%`,
                  ...(dish.subject.bottom ? { "--bottom": `${dish.subject.bottom * 100}%` } : {}),
                } as CSSProperties
              }
            >
              <canvas className="block h-full w-full will-change-transform" />
            </div>
          ))}

          {/* The words. Kept inside the small viewport, clear of a phone's toolbars. */}
          <div className="wrap pointer-events-none relative z-10 flex h-svh flex-col justify-end gap-[clamp(1rem,3svh,2rem)] pb-[clamp(1rem,3svh,2rem)] wide:h-lvh wide:justify-between wide:gap-8 wide:pb-[clamp(1.5rem,4.5vh,3rem)] wide:pt-[clamp(5.5rem,13vh,8.5rem)] short:gap-3 short:pb-3">
            <p className="label hidden items-center gap-3 text-brick wide:flex short:!hidden">
              <span className="inline-block h-px w-10 bg-current" />
              On the table
            </p>

            <div className="grid wide:my-auto wide:max-w-[min(31vw,36rem)]">
              {dishes.map((dish, index) => (
                <article key={dish.id} data-dish={index} className={`${STACK} self-end wide:self-center ${index ? "invisible" : ""}`}>
                  <p data-dish-text className="label flex items-center gap-3 text-brick">
                    {dish.group}
                    <span className="tabular-nums text-ink/45">
                      {number(index)} / {number(dishes.length - 1)}
                    </span>
                  </p>
                  <h3 className="display mt-[clamp(0.5rem,1.6svh,1.25rem)] text-[clamp(2.3rem,min(11.5vw,6.2svh),4.25rem)] wide:text-[clamp(2.4rem,min(4.9vw,10.5lvh),6.5rem)]">
                    <span className={MASK}>
                      <span data-dish-line className="block whitespace-nowrap will-change-transform">
                        {dish.title}
                      </span>
                    </span>
                    <span className={MASK}>
                      <em data-dish-line className="block whitespace-nowrap will-change-transform">
                        {dish.accent}
                      </em>
                    </span>
                  </h3>
                  <p
                    data-dish-text
                    className="mt-[clamp(0.6rem,1.8svh,1.5rem)] max-w-[32rem] text-[0.9375rem] leading-snug text-ink/75 short:hidden wide:text-[length:var(--text-lede)] wide:leading-normal"
                  >
                    {dish.note}
                  </p>
                  {/* What goes on the plate, in the order it lands. */}
                  <ol
                    data-dish-text
                    aria-label={`What goes on the plate: ${dish.title} ${dish.accent}`}
                    className="label mt-[clamp(0.75rem,2svh,1.75rem)] flex flex-wrap gap-x-5 gap-y-1.5 roomy:flex-col roomy:gap-y-2.5"
                  >
                    {dish.steps.map((step, k) => (
                      <li key={step.name} data-dish-step={k} className="dish-step flex items-center gap-2.5">
                        {step.name}
                      </li>
                    ))}
                  </ol>
                  <p data-dish-text className="mt-[clamp(0.75rem,2svh,1.75rem)] font-display text-[clamp(1.6rem,2.3vw,2.25rem)] leading-none">
                    {dish.price ?? "Ask at the counter"}
                  </p>
                </article>
              ))}
            </div>

            {/* Where we are: one line per dish, filling during its turn. Each is a way to jump there. */}
            <div className="pointer-events-auto flex items-end gap-[clamp(1rem,3vw,3rem)]">
              <ol className="grid flex-1 grid-cols-7 gap-1.5 sm:gap-3">
                {dishes.map((dish, index) => (
                  <li key={dish.id}>
                    <button
                      type="button"
                      data-dish-mark={index}
                      aria-label={`Go to ${dish.title} ${dish.accent}`}
                      className="label block w-full cursor-pointer pb-1 pt-3 text-left"
                    >
                      <span className="block h-px w-full bg-ink/15">
                        <span data-dish-bar className="block h-[2px] origin-left bg-brick" style={{ transform: "scaleX(0)" }} />
                      </span>
                      <span className="mt-3 hidden truncate lg:block">
                        <span className="mr-2 tabular-nums text-ink/45">{number(index)}</span>
                        {dish.short}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <a href="#menu" className="label link hidden shrink-0 pb-1 sm:block">
                Full menu ↓
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ── Without motion (or without script): the same dishes, finished, as a plain grid. ── */}
      <ul className="wrap grid gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-16 pb-[clamp(6rem,12vw,12rem)] sm:grid-cols-2 lg:grid-cols-3 motion-safe:[.js_&]:hidden">
        {dishes.map((dish, index) => (
          <li key={dish.id}>
            <div className="dish-still relative aspect-[16/9] w-full">
              <Image
                src={`/frames/dishes/${dish.id}/poster.webp`}
                alt={dish.alt}
                fill
                sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
                placeholder="blur"
                blurDataURL={dishFrames.dishes[dish.id].posterBlur}
                className="object-cover"
              />
            </div>
            <p className="label mt-5 flex items-center gap-3 text-brick">
              {dish.group}
              <span className="tabular-nums text-ink/45">
                {number(index)} / {number(dishes.length - 1)}
              </span>
            </p>
            <h3 className="display mt-3 text-[clamp(2rem,3vw,3rem)]">
              {dish.title} <em>{dish.accent}</em>
            </h3>
            <p className="mt-3 max-w-[32rem] text-ink/75">{dish.note}</p>
            <p className="label mt-4 text-ink/55">{dish.steps.map((step) => step.name).join(" · ")}</p>
            <p className="mt-4 font-display text-[1.75rem] leading-none">{dish.price ?? "Ask at the counter"}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
