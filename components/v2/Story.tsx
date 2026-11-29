import { business } from "@/content/business";
import { menu } from "@/content/menu";

const pupusas = menu.find((section) => section.id === "pupusas")!;
export const fillings = pupusas.groups[0].items;

/** What is inside, from the top down. Shown as callouts on the opened pupusa. */
const layers = [
  { name: "Masa", note: "Corn, or rice flour" },
  { name: "Queso", note: "Cheese" },
  { name: "Frijol", note: "Beans" },
  { name: "Masa", note: "Sealed and patted flat by hand" },
];

/** With motion the chapters share the screen and take turns; without it they are a plain column. */
const CHAPTER = "absolute inset-0 motion-reduce:relative motion-reduce:inset-auto";
const LATER = `${CHAPTER} motion-safe:[.js_&]:invisible`;

/**
 * What comes after the walk in from the street (the hero): you are at your table, and
 * the story is told by one pupusa (the 3D stage behind this text: see
 * components/v2/Experience.tsx, lib/stage.ts). Five chapters over one long scroll:
 *
 *   0  the table        it is served, seen from above
 *   1  the lift         it comes up off the plate and turns in the light
 *   2  the inside       it opens: masa, queso, frijol, masa
 *   3  the griddle      it goes on the comal raw and browns as you scroll
 *   4  sixteen          a wheel of sixteen turns past, one name at a time
 *
 * This file is only the words. They are placed and timed by Experience.
 */
export function Story() {
  return (
    <section
      id="pupusas"
      data-story
      data-air="none"
      aria-label={`${business.name}: the pupusa, from the table to the griddle`}
      className="relative h-[900lvh] text-paper motion-reduce:h-auto"
    >
      <div className="sticky top-0 h-lvh overflow-hidden motion-reduce:relative motion-reduce:h-auto">
        {/* Everything readable sits inside the small viewport, clear of a phone's toolbars. */}
        <div className="absolute inset-x-0 top-0 h-svh motion-reduce:relative motion-reduce:h-auto motion-reduce:space-y-28 motion-reduce:py-36">
          {/* 0 · The table */}
          <div data-chapter="0" className={`${CHAPTER} wrap flex flex-col justify-between pb-[clamp(1.5rem,4vh,3rem)] pt-[clamp(5rem,11vh,7rem)]`}>
            <div>
              <p className="label mb-[clamp(0.75rem,2vh,1.5rem)] flex items-center gap-3">
                <span className="inline-block h-px w-10 bg-current" />
                Made by hand · Cooked on the griddle
              </p>
              <h2 className="display text-[clamp(2.9rem,min(9.6vw,20vh),12.5rem)] [text-shadow:0_4px_40px_rgb(20_10_8/0.45)]">
                <span className="block">Your table</span>
                <em className="block">is ready.</em>
              </h2>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
              <div className="max-w-[20rem] border border-paper/25 bg-ember/60 p-5 backdrop-blur-md">
                <p className="display text-[clamp(1.05rem,1.5vw,1.4rem)] leading-[1.02]">
                  Pupusas. <em>Sixteen ways.</em>
                </p>
                <p className="mt-3 hidden text-[0.9375rem] leading-snug text-paper/85 sm:block">
                  Served the Salvadoran way, with curtido and red salsa. Both are already on your table.
                </p>
                <p className="label mt-4 border-t border-dotted border-paper/40 pt-4 text-paper/80">
                  Corn masa or rice flour
                  <br />
                  $4.49 – $4.99 each
                </p>
              </div>
              <p className="label hidden items-center gap-3 border border-paper/25 bg-ember/60 px-4 py-3 backdrop-blur-md md:flex motion-reduce:!hidden">
                <span className="relative block h-12 w-px overflow-hidden bg-paper/25">
                  <span className="cue-line absolute inset-0 bg-paper" />
                </span>
                Scroll to continue
              </p>
            </div>
          </div>

          {/* 1 · The lift */}
          <div data-chapter="1" className={`${LATER} wrap flex flex-col justify-between py-[clamp(6rem,16vh,10rem)] wide:flex-row wide:items-center wide:py-0`}>
            <h2 className="display max-w-[9ch] text-[length:var(--text-title)]">
              This isn’t just <em>a tortilla.</em>
            </h2>
            <p className="max-w-[22rem] text-[length:var(--text-lede)] font-medium leading-snug text-paper/90">
              A pupusa is a thick round of masa, filled before it is patted flat. It is the national dish of El
              Salvador, and what this house is known for.
            </p>
          </div>

          {/* 2 · The inside */}
          <div data-chapter="2" className={`${LATER} wrap flex flex-col justify-between py-[clamp(6rem,14vh,9rem)]`}>
            <div>
              <p className="label mb-5 text-clay">What is inside</p>
              {/* Smaller than the other chapters' titles: the names of the layers need the room beside it. */}
              <h2 className="display max-w-[8ch] text-[length:var(--text-title)] wide:text-[length:calc(var(--text-title)*0.74)]">
                Filled before <em>it’s flat.</em>
              </h2>
            </div>
            <p className="max-w-[21rem] text-[length:var(--text-lede)] font-medium leading-snug text-paper/90">
              The filling goes into a ball of masa first. Then it is sealed, patted into a round between two hands, and
              only then does it meet the heat.
            </p>
            {/* The callouts: each is moved every frame to the rim of its layer (see Experience). */}
            <ol
              aria-label="Layers of a pupusa, top to bottom"
              className="motion-safe:[.js_&]:pointer-events-none motion-safe:[.js_&]:absolute motion-safe:[.js_&]:inset-0 motion-reduce:mt-8 motion-reduce:space-y-3"
            >
              {layers.map((layer, index) => (
                <li
                  key={index}
                  data-callout={index}
                  className="left-0 top-0 will-change-transform motion-safe:[.js_&]:absolute"
                >
                  <span aria-hidden="true" className="absolute right-3 top-0 hidden h-px w-[clamp(2.5rem,11vw,11rem)] bg-paper/60 sm:right-8 sm:w-[clamp(5rem,17vw,17rem)] motion-safe:[.js_&]:block" />
                  <div className="whitespace-nowrap motion-safe:[.js_&]:absolute motion-safe:[.js_&]:right-[calc(clamp(2.5rem,11vw,11rem)+1.5rem)] sm:motion-safe:[.js_&]:right-[calc(clamp(5rem,17vw,17rem)+3.5rem)] motion-safe:[.js_&]:-translate-y-1/2 motion-safe:[.js_&]:text-right">
                    <p className="display text-[clamp(1rem,1.9vw,2rem)]">
                      <span className="mr-2 align-[0.35em] text-[0.5em] font-semibold tracking-[0.2em] text-clay">0{index + 1}</span>
                      {layer.name}
                    </p>
                    <p className="label mt-1 hidden text-paper/70 sm:block">{layer.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* 3 · The griddle */}
          <div data-chapter="3" className={`${LATER} wrap flex flex-col justify-between py-[clamp(6rem,14vh,9rem)]`}>
            <div>
              <p className="label mb-5 text-clay">A la plancha</p>
              <h2 className="display max-w-[8ch] text-[length:var(--text-title)]">
                Hot off <em>the griddle.</em>
              </h2>
            </div>
            <div className="max-w-[21rem]">
              <p className="text-[length:var(--text-lede)] font-medium leading-snug text-paper/90">
                It goes on pale and comes off blistered and golden. Keep scrolling: you are doing the cooking.
              </p>
              {/* From raw to golden: filled by the same scroll that browns the pupusa. */}
              <div aria-hidden="true" className="mt-6 motion-reduce:hidden">
                <span className="block h-px w-full bg-paper/25">
                  <span data-done-bar className="block h-full origin-left bg-clay" style={{ transform: "scaleX(0)" }} />
                </span>
                <p className="label mt-3 flex justify-between text-paper/70">
                  <span>Raw</span>
                  <span>Golden</span>
                </p>
              </div>
            </div>
          </div>

          {/* 4 · Sixteen */}
          <div data-chapter="4" className={`${LATER} wrap flex flex-col justify-between py-[clamp(6rem,14vh,9rem)]`}>
            <div>
              <p className="label mb-5 text-clay">Sixteen fillings · Corn or rice</p>
              <h2 className="sr-only">Sixteen fillings</h2>
              {/* One name at a time, rolling like a counter as the wheel turns. */}
              <div className="display h-[2.02em] max-w-[11ch] overflow-hidden text-[clamp(2.2rem,min(6vw,12vh),7rem)] leading-[1.01] [text-shadow:0_3px_30px_rgb(20_10_8/0.75)] motion-reduce:h-auto motion-reduce:max-w-none motion-reduce:text-[1.5rem]">
                <ul data-fillings className="transition-transform duration-700 ease-[var(--ease-out)] will-change-transform motion-reduce:columns-2">
                  {fillings.map((item) => (
                    <li key={item.name} className="flex h-[2.02em] items-end motion-reduce:h-auto">
                      {item.name}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-5 h-[1.6em] overflow-hidden text-[length:var(--text-lede)] font-medium text-paper/85 motion-reduce:hidden">
                <span data-filling-notes className="block transition-transform duration-700 ease-[var(--ease-out)]">
                  {fillings.map((item) => (
                    <span key={item.name} className="block h-[1.6em]">
                      {item.note}
                    </span>
                  ))}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
              <p className="display text-[clamp(1.4rem,2.4vw,2.5rem)] tabular-nums">
                <span data-filling-count>01</span>
                <span className="text-paper/45"> / {fillings.length}</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <p className="display text-[clamp(1.1rem,1.6vw,1.6rem)]">$4.49 – $4.99</p>
                <a
                  href="#menu"
                  data-magnetic
                  className="btn label rounded-full bg-paper px-7 py-4 text-ink [--btn-fill:var(--clay)] [--btn-ink:var(--ink)]"
                >
                  See the menu
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
