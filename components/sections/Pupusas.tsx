import { ArchImage } from "@/components/ui/ArchImage";
import { Marquee } from "@/components/ui/Marquee";

/** What the press has written. Short quotations, credited. */
const press = [
  {
    quote: "The pupusas here are excellent, satisfyingly big, and can be made from either cornmeal or rice flour.",
    source: "The Infatuation",
  },
  { quote: "A South L.A. favorite.", source: "LAist" },
];

const words = [
  "Pupusas",
  "Curtido",
  "Loroco",
  "Casamiento",
  "Horchata",
  "Sopa de Patas",
  "Plátanos",
  "Atol de Elote",
  "Marañón",
  "7 Mares",
];

/** The dish the house is known for, with the one photo of it we have. */
export function Pupusas() {
  return (
    <>
      <section id="pupusas" className="bg-paper pb-[clamp(6rem,12vw,12rem)]">
        <div className="wrap grid items-end gap-x-[clamp(2rem,7vw,8rem)] gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <ArchImage
            name="pupusas"
            alt="Two pupusas on a white plate, one cut open to show beans and cheese, with a jar of curtido and a bottle of red salsa behind."
            sizes="(min-width: 1024px) 40vw, 90vw"
            className="mx-auto aspect-[3/4] w-full max-w-[34rem]"
            position="50% 60%"
          />

          <div className="lg:pb-[clamp(1rem,4vw,5rem)]">
            <p data-reveal className="label mb-6 text-brick">
              The pupusa
            </p>
            <h2 data-split className="display text-[length:var(--text-title)]">
              Sixteen fillings, <em>corn or rice.</em>
            </h2>
            <div data-reveal className="mt-8 max-w-[34rem] space-y-5 text-[length:var(--text-lede)] text-ink/80">
              <p>
                A pupusa is a thick round of masa, filled before it is patted flat and cooked on the griddle. Here they
                come sixteen ways, from plain queso to revuelta, loroco, ayote or shrimp, made with corn masa or with
                rice flour.
              </p>
              <p>
                Eat them the Salvadoran way: under a heap of curtido and a spoonful of red salsa. Both are already on
                your table.
              </p>
            </div>
            <p data-reveal className="mt-10 flex flex-wrap items-baseline gap-x-8 gap-y-3">
              <span className="display text-[length:var(--text-heading)]">$4.49 – $4.99</span>
              <a href="#menu" className="label link py-1 text-brick">
                All sixteen →
              </a>
            </p>
          </div>
        </div>

        <div className="wrap mt-[clamp(5rem,10vw,10rem)] grid gap-12 md:grid-cols-2 md:gap-[clamp(2rem,7vw,8rem)]">
          {press.map((item, index) => (
            <figure key={item.source} data-reveal data-delay={index * 0.12} className="border-t border-ink/15 pt-8">
              <blockquote className="font-display text-[length:var(--text-heading)] font-light italic leading-[1.2]">
                “{item.quote}”
              </blockquote>
              <figcaption className="label mt-6 text-ink/60">{item.source}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* The words of the kitchen drift past while the paper deepens into the menu's sand. */}
      <div style={{ backgroundImage: "linear-gradient(to bottom, var(--paper), var(--sand))" }}>
        <Marquee
          items={words}
          className="py-[clamp(2rem,5vw,5rem)] font-display text-[clamp(3rem,9vw,9.5rem)] font-light leading-none text-brick [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)]"
        />
      </div>
    </>
  );
}
