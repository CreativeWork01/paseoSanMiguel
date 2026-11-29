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

/**
 * The building, as a row of arched photos. On phones and with reduced motion it is an
 * ordinary row to swipe. On wide screens the page's downward scroll turns into a sideways
 * one, and the whole point of the code below is that the turn has no corner in it:
 *
 *  1. Approach. While the section rises into view, its content slows to a stop like
 *     something being set down (instead of halting dead when it sticks), and the row is
 *     already gliding left, slowly at first, reaching full speed exactly as the section
 *     locks to the screen. The vertical movement eases out as the horizontal one eases in.
 *  2. Across. The row moves one pixel per pixel scrolled, then eases to rest at its end.
 *  3. Cover. The row is done; it steps back (smaller, softer, dimmer) and holds while the
 *     next section rises over it with its arch (see Rise).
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
        const tiles = section.querySelector<HTMLElement>("[data-house-tiles]");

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
          gsap.set(frame, {
            y: settle,
            scale: 1 - 0.1 * c,
            opacity: 1 - 0.7 * c,
            filter: c > 0 ? `blur(${(16 * c).toFixed(2)}px)` : "none",
          });
          if (bar) gsap.set(bar, { scaleX: d ? clamp01(x / d) : 0 });
          // The floor goes by underfoot at the pace of the photographs.
          if (tiles) tiles.style.backgroundPositionX = `${(lead - x).toFixed(1)}px`;

          // The arches stand along a curved wall: each one arrives soft and turned away on
          // the right, faces you squarely as it passes the middle of the screen, and turns
          // away again as it leaves on the left. The photo drifts a little inside it.
          const vw = window.innerWidth;
          for (const figure of figures) {
            const box = figure.getBoundingClientRect();
            const focus = clamp01((1.02 - box.left / vw) / 0.4);
            /** −1 at the left edge of the screen, 0 in the middle, 1 at the right edge. */
            const across = Math.max(-1.5, Math.min(1.5, (box.left + box.width / 2 - vw / 2) / (vw / 2)));
            gsap.set(figure.firstElementChild, {
              scale: 0.9 + 0.1 * focus,
              opacity: 0.35 + 0.65 * focus,
              filter: focus < 1 ? `blur(${(16 * (1 - focus)).toFixed(2)}px)` : "none",
              rotationY: across * -30,
              z: -Math.abs(across) * 150,
              transformPerspective: 1300,
            });
            const crossed = clamp01((vw - box.left) / (vw + box.width));
            gsap.set(figure.querySelector("[data-house-photo]"), { xPercent: -6 + 12 * crossed });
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
          gsap.set("[data-house-photo]", { clearProps: "all" });
          if (tiles) tiles.style.backgroundPositionX = "";
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="gallery" data-air="embers" className="relative bg-ember text-paper">
      {/* The brickwork fades out towards both edges, so the seams with its neighbours are clean. */}
      <div className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,#000_18%,#000_82%,transparent)]">
        <div className="bricks absolute inset-0 text-paper opacity-[0.045]" />
      </div>

      <div
        ref={stage}
        className="relative flex flex-col justify-center overflow-hidden py-[clamp(5rem,10vw,8rem)] lg:sticky lg:top-0 lg:h-screen lg:py-0"
      >
        <div
          ref={track}
          className="no-scrollbar flex w-full snap-x snap-mandatory scroll-px-[var(--gutter)] items-start gap-[clamp(1.5rem,5vw,6rem)] overflow-x-auto px-[var(--gutter)] will-change-transform lg:w-max lg:snap-none lg:items-center lg:overflow-visible"
        >
          <div className="w-[min(82vw,34rem)] shrink-0 snap-start self-center lg:mr-[4vw] lg:w-[clamp(30rem,34vw,50rem)]">
            <p className="label mb-6 text-clay">The building</p>
            <h2 className="display text-[length:var(--text-title)]">
              The house <em>on the corner.</em>
            </h2>
            <p className="mt-8 max-w-[26rem] text-[length:var(--text-lede)] text-paper/75">
              Arched windows, red brick inside and out, terracotta underfoot and a patio along the side. Look for the
              blue letters above the roof at Martin Luther King Jr. Blvd and La Salle Ave.
            </p>
          </div>

          {photos.map((photo, index) => {
            const image = images[photo.name];
            return (
              <figure key={photo.name} data-house-figure className={`shrink-0 snap-center ${photo.frame}`}>
                <div data-house-arch className="arch relative h-full w-full origin-bottom bg-ink">
                  <div data-house-photo className="absolute -inset-x-[8%] inset-y-0">
                    <Image
                      src={image.src}
                      alt={photo.alt}
                      fill
                      sizes="(min-width: 1024px) 32rem, 80vw"
                      placeholder="blur"
                      blurDataURL={image.blurDataURL}
                      className="object-cover transition-transform duration-[1400ms] ease-[var(--ease-out)] hover:scale-[1.06]"
                      style={{ objectPosition: photo.position }}
                    />
                  </div>
                </div>
                <figcaption className="label mt-5 flex justify-between text-paper/70">
                  <span>{photo.caption}</span>
                  <span className="tabular-nums">
                    {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
                  </span>
                </figcaption>
              </figure>
            );
          })}

          <div className="hidden w-[30vw] shrink-0 self-center lg:block">
            <p className="display text-[length:var(--text-heading)] text-paper/85">
              Come as you are. <em>Stay for the second pupusa.</em>
            </p>
          </div>
        </div>

        {/* The terracotta floor of the house, running off into the dark (wide screens with motion). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 hidden h-[36%] [mask-image:linear-gradient(to_top,#000_6%,transparent_50%)] [perspective:640px] motion-reduce:!hidden lg:block"
        >
          <div data-house-tiles className="tiles absolute -inset-x-1/2 bottom-0 h-[260%] origin-bottom [transform:rotateX(77deg)]" />
        </div>

        <div className="wrap absolute inset-x-0 bottom-10 hidden lg:block">
          <span className="block h-px w-full bg-paper/15">
            <span data-house-bar className="block h-full origin-left bg-clay" />
          </span>
        </div>
      </div>
    </section>
  );
}
