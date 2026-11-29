import { business } from "@/content/business";
import { menu } from "@/content/menu";

const fillings = menu.find((section) => section.id === "pupusas")!.groups[0].items.length;

/** The first thing after the walk: one sentence that says what this place is, and three numbers. */
export function Welcome() {
  return (
    <section aria-label="Welcome" className="pointer-events-none relative z-10 -mt-[55lvh]">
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
          Bienvenidos
        </p>

        <p data-words className="display max-w-[21ch] text-[clamp(2.1rem,5vw,5.5rem)]">
          A brick house with a clay-tile roof on Martin Luther King Jr. Blvd. Inside, the cooking of El Salvador:
          pupusas hot off the griddle, a jar of curtido on every table, and soup by the bowl.
        </p>

        <dl className="mt-[clamp(4rem,9vw,9rem)] grid gap-10 sm:grid-cols-3 sm:gap-8">
          <div data-reveal className="border-t border-ink/15 pt-6">
            <dd className="display text-[clamp(3.5rem,7vw,7rem)] text-brick">
              <span data-count={fillings}>{fillings}</span>
            </dd>
            <dt className="mt-3 max-w-[18ch] text-ink/70">pupusa fillings, in corn masa or rice flour</dt>
          </div>
          <div data-reveal data-delay="0.1" className="border-t border-ink/15 pt-6">
            <dd className="display text-[clamp(3.5rem,7vw,7rem)] text-brick">
              9<span className="px-[0.08em] text-clay">–</span>9
            </dd>
            <dt className="mt-3 max-w-[18ch] text-ink/70">open every day of the week, morning to night</dt>
          </div>
          <div data-reveal data-delay="0.2" className="border-t border-ink/15 pt-6">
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
