"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP, MQ } from "@/lib/gsap";
import images from "@/content/images.generated.json";

type Photo = {
  name: keyof typeof images;
  alt: string;
  caption: string;
  /** Frame proportions and how far it sits from the top of the row. */
  frame: string;
  position?: string;
};

const photos: Photo[] = [
  {
    name: "facade",
    alt: "The restaurant from the sidewalk: a row of brick arches under a clay-tile roof, with potted palms by the door.",
    caption: "Brick arches on the boulevard",
    frame: "aspect-[4/5] w-[min(78vw,30rem)]",
    position: "58% 50%",
  },
  {
    name: "door",
    alt: "The glass front door set inside a brick arch.",
    caption: "The front door",
    frame: "aspect-[3/4] w-[min(62vw,22rem)] lg:mt-[14vh]",
    position: "45% 50%",
  },
  {
    name: "aisle",
    alt: "Inside: wooden booths along the arched windows, terracotta floor tiles and a brick wall.",
    caption: "Booths by the windows",
    frame: "aspect-[3/4] w-[min(78vw,28rem)]",
  },
  {
    name: "counter",
    alt: "The brick counter with an arched pass to the kitchen and a large plant on top.",
    caption: "The counter",
    frame: "aspect-[4/5] w-[min(62vw,24rem)] lg:mt-[10vh]",
    position: "70% 50%",
  },
  {
    name: "patio",
    alt: "The covered patio at the side of the building, edged with planters and string lights.",
    caption: "The patio",
    frame: "aspect-[4/5] w-[min(78vw,30rem)]",
    position: "45% 50%",
  },
  {
    name: "sign",
    alt: "The blue Paseo San Miguel sign above the clay-tile roof, with a tall palm behind.",
    caption: "Blue letters over the roof",
    frame: "aspect-[3/4] w-[min(62vw,22rem)] lg:mt-[14vh]",
    position: "60% 50%",
  },
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
/** Fast at first, then gently to rest. */
const settle3 = (value: number) => 1 - (1 - value) ** 3;

/** An arch not yet built (only its lower part is there), and one that stands. */
const ARCH = (open: number) => `inset(${open.toFixed(2)}% 0% 0% 0% round 999px 999px 0px 0px)`;
const UNBUILT = 46;

/**
 * The words that open the row. On wide screens they are its first item and travel with it;
 * on a phone they stand above it, so the photographs have the whole width (`reveal`: they
 * come in with the page, like any other heading).
 */
function Intro({ reveal = false }: { reveal?: boolean }) {
  return (
    <>
      <p data-reveal={reveal || undefined} className="label mb-6 flex items-center gap-3 text-brick">
        <span className="inline-block h-px w-10 bg-current" />
        The building
      </p>
      <h2 data-split={reveal || undefined} className="display text-[length:var(--text-title)]">
        The house <em>on the corner.</em>
      </h2>
      <p data-reveal={reveal || undefined} className="mt-8 max-w-[26rem] text-[length:var(--text-lede)] text-ink/75">
        Arched windows, red brick inside and out, terracotta underfoot and a patio along the side. Look for the blue
        letters above the roof at Martin Luther King Jr. Blvd and La Salle Ave.
      </p>
    </>
  );
}

/**
 * The building, as a row of arched photos on the bare page. On phones it is a row to swipe
 * under its heading, and each arch is built the first time it comes into view; with reduced
 * motion it is the same row, standing still. On wide screens the page's downward scroll
 * turns into a sideways one, and the whole point of the code below is that the turn has no
 * corner in it:
 *
 *  1. Approach. While the section rises into view, its content slows to a stop like
 *     something being set down (instead of halting dead when it sticks), and the row is
 *     already gliding left, slowly at first, reaching full speed exactly as the section
 *     locks to the screen. The vertical movement eases out as the horizontal one eases in.
 *  2. Across. The row moves one pixel per pixel scrolled, then eases to rest at its end.
 *     Each arch is built as it comes in from the right: it grows up from its sill, and the
 *     photograph inside settles back from a little too close, then drifts as it crosses.
 *  3. Cover. The row is done; it steps back (smaller, dimmer) and holds while the next
 *     section rises over it with its arch (see Rise).
 *
 * Everything is computed from the scroll position in one place, so the three phases meet
 * at matching speeds.
 */
export function House() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MQ.desktop} and ${MQ.motion}`, () => {
        const section = root.current!;
        const frame = stage.current!;
        const row = track.current!;
        const figures = gsap.utils.toArray<HTMLElement>("[data-house-figure]");
        const bar = section.querySelector<HTMLElement>("[data-house-bar]");

        const vh = () => window.innerHeight;
        /** How far the row has to travel sideways. */
        const distance = () => Math.max(0, row.scrollWidth - window.innerWidth);
        /** Scroll spent slowing down at the end of the row (it covers half of this). */
        const slowing = () => Math.min(vh() * 0.5, distance());
        /** Scroll spent going across. */
        const across = () => distance() + slowing() / 2;
        /** Scroll spent held still while the next section covers this one (matches Rise). */
        const cover = () => vh() * 0.9;

        const setHeight = () => {
          section.style.height = `${vh() + across() + cover()}px`;
        };
        setHeight();
        // Before ScrollTrigger measures the page again (resize, fonts in), size the section again.
        ScrollTrigger.addEventListener("refreshInit", setHeight);

        const update = (self: ScrollTrigger) => {
          const h = vh();
          const d = distance();
          const e = slowing();
          /** Pixels scrolled since the section's top edge appeared at the bottom of the screen. */
          const s = self.scroll() - self.start;

          // 1 · Approach
          const left = clamp01(1 - s / h) * h; // still to go before it locks
          const settle = (2 * left * left) / h - (left * left * left) / (h * h) - left;
          const lead = (h / 2) * (1 - clamp01(s / h) ** 2);

          // 2 · Across: full speed, then a gentle stop over the last stretch
          const t = Math.min(Math.max(s - h, 0), across());
          const cruise = d - e / 2;
          const u = e ? clamp01((t - cruise) / e) : 0;
          const x = t <= cruise ? t : cruise + (e / 2) * (2 * u - u * u);

          // 3 · Cover
          const c = clamp01((s - h - across()) / cover());

          gsap.set(row, { x: lead - x });
          gsap.set(frame, { y: settle, scale: 1 - 0.06 * c, opacity: 1 - 0.65 * c });
          if (bar) gsap.set(bar, { scaleX: d ? clamp01(x / d) : 0 });

          // Each arch is built as it comes in: it grows up from its sill while the photograph
          // inside settles back, and the photograph goes on drifting until it has left.
          const vw = window.innerWidth;
          for (const figure of figures) {
            const box = figure.getBoundingClientRect();
            const built = settle3(clamp01((1.04 - box.left / vw) / 0.46));
            gsap.set(figure.firstElementChild, {
              clipPath: built < 1 ? ARCH((1 - built) * UNBUILT) : "none",
            });
            const crossed = clamp01((vw - box.left) / (vw + box.width));
            gsap.set(figure.querySelector("[data-house-photo]"), { xPercent: -6 + 12 * crossed, scale: 1.22 - 0.22 * built });
            gsap.set(figure.querySelector("figcaption"), { opacity: clamp01(built * 2.2 - 1.2), y: 14 * (1 - built) });
          }
        };

        const trigger = ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: "bottom bottom",
          onUpdate: update,
          onRefresh: update,
        });

        return () => {
          trigger.kill();
          ScrollTrigger.removeEventListener("refreshInit", setHeight);
          section.style.height = "";
          const touched = [row, frame, bar, ...figures.map((figure) => figure.firstElementChild)];
          gsap.set(touched.filter(Boolean), { clearProps: "all" });
          gsap.set("[data-house-photo], [data-house-figure] figcaption", { clearProps: "all" });
        };
      });

      // On a phone the row is swiped by hand. Each arch is built the first time it is seen:
      // it grows up from its sill, the photograph settles back, and its caption follows.
      mm.add(`(max-width: 1023.98px) and ${MQ.motion}`, () => {
        const figures = gsap.utils.toArray<HTMLElement>("[data-house-figure]");
        const parts = (figure: HTMLElement) => ({
          arch: figure.firstElementChild,
          photo: figure.querySelector("[data-house-photo]"),
          caption: figure.querySelector("figcaption"),
        });
        const all = figures.flatMap((figure) => Object.values(parts(figure))).filter(Boolean);
        const building: gsap.core.Tween[] = [];

        for (const figure of figures) {
          const { arch, photo, caption } = parts(figure);
          gsap.set(arch, { clipPath: ARCH(UNBUILT) });
          gsap.set(photo, { scale: 1.22 });
          gsap.set(caption, { opacity: 0, y: 14 });
        }

        const seen = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              seen.unobserve(entry.target);
              const { arch, photo, caption } = parts(entry.target as HTMLElement);
              // The arch's opening is one number; its shape is written out from it each frame.
              const sill = { open: UNBUILT };
              building.push(
                gsap.to(sill, {
                  open: 0,
                  duration: 1.5,
                  ease: "expo.out",
                  onUpdate: () => gsap.set(arch, { clipPath: ARCH(sill.open) }),
                  onComplete: () => gsap.set(arch, { clearProps: "clipPath" }),
                }),
              );
              gsap.to(photo, { scale: 1, duration: 2, ease: "expo.out" });
              gsap.to(caption, { opacity: 1, y: 0, duration: 1, delay: 0.3 });
            }
          },
          { threshold: 0.18 },
        );
        figures.forEach((figure) => seen.observe(figure));

        return () => {
          seen.disconnect();
          building.forEach((tween) => tween.kill());
          gsap.killTweensOf(all);
          gsap.set(all, { clearProps: "all" });
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="house" className="relative bg-paper text-ink">
      <div
        ref={stage}
        className="relative flex flex-col justify-center overflow-hidden py-[clamp(5rem,10vw,8rem)] lg:sticky lg:top-0 lg:h-screen lg:py-0"
      >
        <div className="wrap mb-[clamp(2.5rem,9vw,4.5rem)] lg:hidden">
          <Intro reveal />
        </div>

        {/* A row to swipe; where the script drives it (wide screen, motion allowed), a track as long as its photos. */}
        <div
          ref={track}
          className="no-scrollbar flex w-full snap-x snap-mandatory scroll-px-[var(--gutter)] items-start gap-[clamp(1.5rem,5vw,6rem)] overflow-x-auto px-[var(--gutter)] will-change-transform lg:items-center lg:motion-safe:[.js_&]:w-max lg:motion-safe:[.js_&]:snap-none lg:motion-safe:[.js_&]:overflow-visible"
        >
          <div className="hidden shrink-0 snap-start self-center lg:mr-[4vw] lg:block lg:w-[clamp(30rem,34vw,50rem)]">
            <Intro />
          </div>

          {photos.map((photo, index) => {
            const image = images[photo.name];
            return (
              <figure key={photo.name} data-house-figure className={`shrink-0 snap-center ${photo.frame}`}>
                <div data-house-arch className="arch relative h-full w-full bg-sand will-change-[clip-path]">
                  <div data-house-photo className="absolute -inset-x-[8%] inset-y-0 will-change-transform">
                    <Image
                      src={image.src}
                      alt={photo.alt}
                      fill
                      sizes="(min-width: 1024px) 32rem, 80vw"
                      placeholder="blur"
                      blurDataURL={image.blurDataURL}
                      className="object-cover transition-transform duration-[1400ms] ease-[var(--ease-out)] hover:scale-[1.05]"
                      style={{ objectPosition: photo.position }}
                    />
                  </div>
                </div>
                <figcaption className="label mt-5 flex justify-between text-ink/65">
                  <span>{photo.caption}</span>
                  <span className="tabular-nums">
                    {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
                  </span>
                </figcaption>
              </figure>
            );
          })}

          <div className="hidden w-[30vw] shrink-0 self-center lg:block">
            <p className="display text-[clamp(2rem,3.2vw,3.75rem)]">
              Come as you are. <em>Stay for the second pupusa.</em>
            </p>
          </div>
        </div>

        <div className="wrap absolute inset-x-0 bottom-10 hidden lg:block">
          <span className="block h-px w-full bg-ink/12">
            <span data-house-bar className="block h-full origin-left bg-brick" />
          </span>
        </div>
      </div>
    </section>
  );
}
