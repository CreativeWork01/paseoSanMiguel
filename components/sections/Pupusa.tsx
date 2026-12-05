"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, SplitText, useGSAP, MQ } from "@/lib/gsap";
import { createSequence, slowConnection } from "@/lib/sequence";
import { getLenis } from "@/lib/lenis";
import spin from "@/content/pupusa.generated.json";

type SetName = keyof typeof spin.sets;

/** What the turn shows, in the order it comes round to the front. */
const steps = [
  {
    name: "Off the griddle",
    title: "Patted by hand,",
    accent: "one by one.",
    text: "The national dish of El Salvador: corn masa, filled and closed in the palm of the hand, then onto the griddle until it blisters.",
  },
  {
    name: "On the side",
    title: "Curtido and",
    accent: "salsa roja.",
    text: "Pickled cabbage for the crunch, tomato salsa for the heat. Both go on top, as much as you like.",
  },
  {
    name: "Inside",
    title: "The cheese",
    accent: "always stretches.",
    text: "Quesillo, melted all the way through. Pull one apart and see how far it goes.",
  },
];

/** How much of the section's scroll the turn takes; the rest is spent resting on the stretched cheese. */
const TURN = 0.93;
/** Where in the turn (0–1) each caption comes on: the sides come round at about 130°, the lifted pupusa at about 250°. */
const MARKS = [0, 0.36, 0.69, 1];

/** With motion the captions share one spot and take turns. */
const STACK = "[grid-area:1/1]";
/** A line of a title sits in a mask and slides up into it (padded, so tails of letters are not cut). */
const MASK = "block overflow-hidden px-[0.08em] pb-[0.2em] pt-[0.12em] -mx-[0.08em] -mb-[0.2em] -mt-[0.12em]";

const RATIO = spin.width / spin.height;
/** The plate's shadow on the wall-coloured floor: a little wider than the plate and a little lower. */
const shadow: CSSProperties = {
  left: `${((spin.plate.x - (spin.plate.width * 1.06) / 2) * 100).toFixed(2)}%`,
  top: `${((spin.plate.y - spin.plate.height / 2 + spin.plate.height * 0.07) * 100).toFixed(2)}%`,
  width: `${(spin.plate.width * 1.06 * 100).toFixed(2)}%`,
  height: `${(spin.plate.height * 1.04 * 100).toFixed(2)}%`,
};

/**
 * The pupusa. A plate of three, modelled and rendered in 3D (source: the Blender scene,
 * turned into cut-out frames by scripts/extract-pupusa.mjs), turned by the scroll: one whole
 * turn of the plate, during which one pupusa is lifted and its cheese stretches.
 *
 * The stage holds still, in the colour of the house's brick, while the page scrolls under
 * it. Because the frames are cut-outs, the page can stand behind the plate: the word
 * "Pupusas" is set across the stage, and the plate (and, at the end, the lifted pupusa)
 * passes in front of it. Three captions take turns as their subject comes round to the
 * front, a ring closes with the turn, and a number counts its degrees.
 *
 * Frames are only fetched as the visitor gets near. With reduced motion, or without script,
 * it is one still picture (the end of the turn) and the same words as a list.
 */
export function Pupusa() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      const el = canvas.current;
      if (!section || !el) return;

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const one = <T extends Element = HTMLElement>(selector: string) => section.querySelector<T>(selector);
        const plate = one("[data-pupusa-plate]");
        const word = one("[data-pupusa-word]");
        const degrees = one("[data-pupusa-degrees]");
        if (!plate) return;

        // The sharper set where the plate is drawn large, the lighter one elsewhere.
        const drawn = plate.offsetWidth * Math.min(window.devicePixelRatio || 1, 2);
        const set: SetName = drawn > 780 && !slowConnection() ? "large" : "small";
        const count = spin.sets[set].count;
        const sequence = createSequence(el, {
          count,
          url: (frame) => `/frames/pupusa/${set}/${String(frame + 1).padStart(4, "0")}.webp?v=${spin.version}`,
          opaque: false,
          maxWidth: spin.sets[set].width,
        });
        if (!sequence) return;

        // The frames are fetched as the visitor gets near, so they never compete with what is on screen.
        const near = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            sequence.load();
            near.disconnect();
          },
          { rootMargin: "220% 0px" },
        );
        near.observe(section);

        // ── One timeline for the whole stage, from 0 to 1, played by the scroll. ──
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8,
            onUpdate: (self) => {
              const turned = Math.min(1, self.progress / TURN);
              if (degrees) degrees.textContent = String(Math.round(turned * 360)).padStart(3, "0");
            },
          },
        });
        timeline
          // The turn. One frame is the same angle as the next, so the plate turns evenly.
          .to(sequence.state, { frame: count - 1, duration: TURN, onUpdate: () => sequence.draw() }, 0)
          .fromTo("[data-pupusa-ring]", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: TURN }, 0)
          // The word drifts across behind the plate, against the turn (and on, while the cheese rests).
          .fromTo(word, { xPercent: 3.5 }, { xPercent: -3.5, duration: 1 }, 0);

        const lines = (i: number) => `[data-pupusa-step="${i}"] [data-pupusa-line]`;
        const text = (i: number) => `[data-pupusa-step="${i}"] [data-pupusa-text]`;
        steps.forEach((_, i) => {
          const from = MARKS[i] * TURN;
          const to = MARKS[i + 1] * TURN;
          // Each short line under the stage fills while its part of the turn plays.
          timeline.fromTo(`[data-pupusa-seg="${i}"]`, { scaleX: 0 }, { scaleX: 1, duration: to - from }, from);
          if (i) timeline.fromTo(`[data-pupusa-mark="${i}"]`, { opacity: 0.45 }, { opacity: 1, duration: 0.02 }, from);
          if (!i) return;
          // One caption leaves upwards through its masks; the next comes up from below.
          timeline
            .fromTo(lines(i - 1), { yPercent: 0 }, { yPercent: -118, duration: 0.045, stagger: 0.008, ease: "power2.in", immediateRender: false }, from - 0.055)
            .fromTo(text(i - 1), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -12, duration: 0.04, ease: "power1.in", immediateRender: false }, from - 0.055)
            .fromTo(`[data-pupusa-step="${i - 1}"]`, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.001, immediateRender: false }, from)
            .fromTo(`[data-pupusa-step="${i}"]`, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, from)
            .fromTo(lines(i), { yPercent: 118 }, { yPercent: 0, duration: 0.07, stagger: 0.014, ease: "power3.out" }, from + 0.004)
            .fromTo(text(i), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power2.out" }, from + 0.035);
        });

        // ── Arriving: the plate is set down as the stage rises into view. ──
        const arriving = gsap.fromTo(
          plate,
          { yPercent: 16, scale: 0.8 },
          {
            yPercent: 0,
            scale: 1,
            ease: "power1.out",
            scrollTrigger: { trigger: section, start: "top bottom", end: "top top", scrub: true },
          },
        );

        // The word is set letter by letter as the stage arrives (once the display font is in).
        let split: SplitText | null = null;
        let cancelled = false;
        document.fonts.ready.then(() => {
          if (cancelled || !word) return;
          split = SplitText.create(word, { type: "chars" });
          gsap.from(split.chars, {
            yPercent: 112,
            duration: 1.6,
            ease: "expo.out",
            stagger: 0.05,
            scrollTrigger: { trigger: section, start: "top 45%" },
          });
        });

        // The steps under the stage are also the way round: a click turns the plate to that part.
        const marks = gsap.utils.toArray<HTMLButtonElement>("[data-pupusa-mark]");
        const go = (event: Event) => {
          const index = Number((event.currentTarget as HTMLElement).dataset.pupusaMark);
          const trigger = timeline.scrollTrigger;
          if (!trigger) return;
          const top = trigger.start + (MARKS[index] * TURN + 0.1) * (trigger.end - trigger.start);
          const lenis = getLenis();
          if (lenis) lenis.scrollTo(top, { duration: 1.6 });
          else window.scrollTo({ top });
        };
        marks.forEach((mark) => mark.addEventListener("click", go));

        return () => {
          cancelled = true;
          near.disconnect();
          arriving.scrollTrigger?.kill();
          split?.revert();
          marks.forEach((mark) => mark.removeEventListener("click", go));
          sequence.destroy();
        };
      });

      // The page below has moved: the stage is tall with motion and one screen without.
      ScrollTrigger.refresh();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="pupusa" aria-label="The pupusa" className="relative bg-brick text-paper">
      {/* ── With motion: the stage. ── */}
      <div className="relative hidden h-[400lvh] motion-safe:[.js_&]:block">
        <div className="sticky top-0 h-lvh overflow-hidden">
          {/* Light on the wall behind the plate, and the wall in shadow towards the floor. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_42%,rgb(196_88_52/0.6),rgb(166_61_36/0)_58%),linear-gradient(to_bottom,rgb(138_46_26/0),rgb(138_46_26/0.75))] wide:bg-[radial-gradient(90%_95%_at_62%_46%,rgb(196_88_52/0.62),rgb(166_61_36/0)_60%),linear-gradient(to_bottom,rgb(138_46_26/0),rgb(138_46_26/0.75))]"
          />

          {/* The word, behind the plate. */}
          <p
            aria-hidden="true"
            className="display pointer-events-none absolute inset-x-0 top-[clamp(4.5rem,11svh,7rem)] overflow-hidden pb-[0.12em] text-center text-[31vw] leading-[0.9] wide:top-[clamp(3rem,7lvh,5.5rem)] wide:text-[min(27vw,44lvh)]"
          >
            <span data-pupusa-word className="inline-block whitespace-nowrap italic will-change-transform">
              Pupusas
            </span>
          </p>

          {/* The plate. The outer box only places it; the inner one is what moves (were they
              one element, the script's transform would replace the centring). */}
          <div
            className="pupusa-plate absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 wide:left-[63%] wide:top-[52.5%]"
            style={{ "--ratio": RATIO } as CSSProperties}
          >
            <div data-pupusa-plate className="absolute inset-0 will-change-transform">
              <span
                aria-hidden="true"
                className="absolute rounded-[50%] bg-[radial-gradient(closest-side,rgb(58_14_4/0.62)_70%,rgb(58_14_4/0))]"
                style={shadow}
              />
              <canvas
                ref={canvas}
                role="img"
                aria-label="A plate of three pupusas with curtido and salsa roja turns once round; one pupusa is lifted and its cheese stretches."
                className="absolute inset-0 h-full w-full"
              />
            </div>
          </div>

          {/* The words. Kept inside the small viewport, clear of a phone's toolbars. */}
          <div className="wrap pointer-events-none relative z-10 flex h-svh flex-col justify-end gap-[clamp(1rem,3svh,2rem)] pb-[clamp(1rem,3svh,2rem)] wide:h-lvh wide:pb-[clamp(1.5rem,4.5vh,3rem)]">
            <div className="grid wide:max-w-[min(30vw,25rem)]">
              {steps.map((step, index) => (
                <article key={step.name} data-pupusa-step={index} className={`${STACK} self-end ${index ? "invisible" : ""}`}>
                  <p data-pupusa-text className="label flex items-center gap-3">
                    <span className="inline-block h-px w-8 bg-current" />
                    {step.name}
                  </p>
                  <h3 className="display mt-[clamp(0.6rem,1.6svh,1.1rem)] text-[clamp(2.1rem,min(10vw,5.6svh),3.75rem)] wide:text-[clamp(2.1rem,min(3.7vw,8lvh),4.75rem)]">
                    <span className={MASK}>
                      <span data-pupusa-line className="block whitespace-nowrap will-change-transform">
                        {step.title}
                      </span>
                    </span>
                    <span className={MASK}>
                      <em data-pupusa-line className="block whitespace-nowrap will-change-transform">
                        {step.accent}
                      </em>
                    </span>
                  </h3>
                  <p
                    data-pupusa-text
                    className="mt-[clamp(0.6rem,1.8svh,1.25rem)] max-w-[30rem] text-[0.9375rem] leading-snug text-paper/85 short:hidden wide:text-[length:var(--text-lede)] wide:leading-normal"
                  >
                    {step.text}
                  </p>
                </article>
              ))}
            </div>

            {/* Where we are in the turn: three short lines, each filling during its own part, and the angle. */}
            <div className="pointer-events-auto flex items-end gap-[clamp(1rem,3vw,3rem)]">
              <ol className="grid flex-1 grid-cols-3 gap-2 sm:gap-4">
                {steps.map((step, index) => (
                  <li key={step.name}>
                    <button
                      type="button"
                      data-pupusa-mark={index}
                      aria-label={`Turn the plate to: ${step.name}`}
                      className="label block w-full cursor-pointer pb-1 pt-3 text-left"
                    >
                      <span className="block h-px w-full bg-paper/25">
                        <span data-pupusa-seg={index} className="block h-[2px] origin-left bg-paper" style={{ transform: "scaleX(0)" }} />
                      </span>
                      <span className="mt-3 block truncate">
                        <span className="mr-2 tabular-nums text-paper/60">0{index + 1}</span>
                        <span className="hidden sm:inline">{step.name}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <p aria-hidden="true" className="flex shrink-0 items-center gap-3 pb-1">
                <svg viewBox="0 0 40 40" className="h-9 w-9 -rotate-90 sm:h-10 sm:w-10">
                  <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
                  <circle
                    data-pupusa-ring
                    cx="20"
                    cy="20"
                    r="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset="1"
                  />
                </svg>
                <span className="font-display text-[clamp(1.5rem,2.2vw,2rem)] leading-none tabular-nums">
                  <span data-pupusa-degrees>000</span>°
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Without motion (or without script): the end of the turn, and the same words as a list. ── */}
      <div className="wrap grid items-center gap-x-[clamp(2rem,6vw,7rem)] gap-y-12 py-[clamp(5rem,10vw,10rem)] lg:grid-cols-2 motion-safe:[.js_&]:hidden">
        <div>
          <p className="label mb-6 flex items-center gap-3">
            <span className="inline-block h-px w-10 bg-current" />
            The national dish of El Salvador
          </p>
          <h2 className="display text-[length:var(--text-title)]">
            Pupusas, <em>patted by hand.</em>
          </h2>
          <ol className="mt-10 space-y-7">
            {steps.map((step) => (
              <li key={step.name}>
                <p className="label text-paper/75">{step.name}</p>
                <p className="display mt-2 text-[length:var(--text-heading)]">
                  {step.title} <em>{step.accent}</em>
                </p>
                <p className="mt-2 max-w-[32rem] text-paper/85">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="relative w-full" style={{ aspectRatio: RATIO }}>
          <Image
            src="/frames/pupusa/poster.webp"
            alt="A plate of three pupusas with curtido and salsa roja; one pupusa is lifted and its melted cheese stretches down to the plate."
            fill
            sizes="(min-width: 1024px) 46vw, 92vw"
            className="object-contain"
          />
        </div>
      </div>
    </section>
  );
}
