import { business } from "@/content/business";
import { menu } from "@/content/menu";
import { ArchImage } from "@/components/ui/ArchImage";

const fillings = menu.find((section) => section.id === "pupusas")!.groups[0].items.length;

/** The first thing after the walk: one sentence that says what this place is, and three numbers. */
export function Welcome() {
  return (
    <section aria-label="Welcome" data-air="dust" className="pointer-events-none relative z-10 -mt-[55lvh]">
      {/* The room does not end at an edge: it dissolves into the paper of the menu. */}
      <div
        aria-hidden="true"
        className="h-[55lvh]"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgb(244 236 223 / 0) 0%, rgb(244 236 223 / 0.5) 45%, rgb(244 236 223 / 0.9) 78%, var(--paper) 100%)",
        }}
      />
      <div className="pointer-events-auto bg-paper">
      <div className="wrap pb-[clamp(6rem,13vw,13rem)] pt-[clamp(3rem,7vw,7rem)]">
        <p data-reveal className="label mb-[clamp(2rem,4vw,4rem)] flex items-center gap-3 text-brick">
          <span className="inline-block h-px w-10 bg-current" />
          Welcome
        </p>

        <div className="grid items-end gap-x-[clamp(2rem,6vw,7rem)] gap-y-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          <p data-words className="display max-w-[21ch] text-[clamp(2.1rem,5vw,5.5rem)]">
            A brick house with a clay-tile roof on Martin Luther King Jr. Blvd. Inside, the cooking of El Salvador:
            pupusas hot off the griddle, a jar of curtido on every table, and soup by the bowl.
          </p>
          {/* The house itself, riding a little higher than the words beside it. */}
          <figure data-drift="46" data-tilt className="mx-auto w-full max-w-[20rem] lg:mx-0 lg:ml-auto lg:max-w-[26rem]">
            <ArchImage
              name="corner"
              alt="The corner of the restaurant: a low brick building with a clay-tile roof and the blue Paseo San Miguel sign, cypress trees and a palm behind it."
              sizes="(min-width: 1024px) 28vw, 70vw"
              className="aspect-[3/4] w-full"
              position="54% 50%"
              particles
            />
            <figcaption data-reveal className="label mt-5 flex justify-between text-ink/60">
              <span>The corner</span>
              <span>MLK Blvd &amp; La Salle Ave</span>
            </figcaption>
          </figure>
        </div>

        <dl className="mt-[clamp(4rem,9vw,9rem)] grid gap-10 sm:grid-cols-3 sm:gap-8">
          <div data-build="left" data-rule className="rule pt-6">
            <dd className="display text-[clamp(3.5rem,7vw,7rem)] text-brick">
              <span data-count={fillings}>{fillings}</span>
            </dd>
            <dt className="mt-3 max-w-[18ch] text-ink/70">pupusa fillings, in corn masa or rice flour</dt>
          </div>
          <div data-build="up" data-rule data-delay="0.1" className="rule pt-6">
            <dd className="display text-[clamp(3.5rem,7vw,7rem)] text-brick">
              9<span className="px-[0.08em] text-clay">–</span>9
            </dd>
            <dt className="mt-3 max-w-[18ch] text-ink/70">open every day of the week, morning to night</dt>
          </div>
          <div data-build="right" data-rule data-delay="0.2" className="rule pt-6">
            <dd className="display text-[clamp(3.5rem,7vw,7rem)] text-brick">
              <span data-count={business.rating.value}>{business.rating.value}</span>
              <span className="ml-[0.12em] align-[0.35em] text-[0.35em] text-clay">★</span>
            </dd>
            <dt className="mt-3 max-w-[20ch] text-ink/70">
              from {business.rating.count.toLocaleString("en-US")} reviews on {business.rating.source}
            </dt>
          </div>
        </dl>
      </div>
      </div>
    </section>
  );
}
