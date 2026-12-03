import { DuskScene } from "@/components/ui/DuskScene";

/**
 * Words a first-time guest will meet on the menu. Plain definitions of common Salvadoran
 * foods and drinks.
 */
const glossary = [
  { term: "Pupusa", meaning: "A thick, hand-patted round of corn or rice masa, filled and cooked on a griddle. The national dish of El Salvador." },
  { term: "Curtido", meaning: "Cabbage slaw with carrot and oregano, lightly pickled. It goes on top of the pupusa." },
  { term: "Loroco", meaning: "The green flower bud of a Central American vine. Herbal, a little nutty, and at its best melted into cheese." },
  { term: "Revuelta", meaning: "“Mixed”: the classic pupusa of pork, beans and cheese together." },
  { term: "Casamiento", meaning: "“Marriage”: rice and beans cooked together." },
  { term: "Horchata", meaning: "The Salvadoran kind is made with ground morro seeds and spices, not only rice." },
  { term: "Ensalada", meaning: "Not a salad: a cold drink full of finely chopped fruit." },
  { term: "Marañón", meaning: "The fruit of the cashew tree, pressed into a tart, fragrant fresco." },
  { term: "Atol de Elote", meaning: "A warm, sweet drink of fresh corn." },
];

/**
 * Where the cooking comes from: the one chapter of the page set in blue. It starts in the
 * blue of the sign over the roof (also the flag's, and añil's, the indigo El Salvador once
 * exported), turns into an evening over the Chaparrastique volcano, and ends at night with
 * a glossary.
 */
export function ElSalvador() {
  return (
    <section id="el-salvador" className="relative overflow-hidden bg-night text-paper">
      <div className="bg-anil">
        <div className="wrap pb-[clamp(3rem,6vw,6rem)] pt-[clamp(4rem,8vw,8rem)]">
          {/* The flag, as three hairlines */}
          <div data-reveal aria-hidden="true" className="mb-[clamp(2rem,4vw,4rem)] w-16 space-y-[5px]">
            <span className="block h-[3px] bg-paper/35" />
            <span className="block h-[3px] bg-paper" />
            <span className="block h-[3px] bg-paper/35" />
          </div>

          <div className="grid gap-x-[clamp(2rem,7vw,8rem)] gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div>
              <p data-reveal className="label mb-6 text-paper/70">
                Where it comes from
              </p>
              <h2 data-split className="display text-[length:var(--text-title)]">
                San Miguel is a city. <em>It is also a volcano.</em>
              </h2>
            </div>
            <div data-build="right" className="space-y-5 self-end text-[length:var(--text-lede)] text-paper/80">
              <p>
                In the east of El Salvador, the city of San Miguel sits at the foot of Chaparrastique, one of the
                country’s most active volcanoes. The cooking on this menu comes from that country: corn masa, red beans,
                loroco, crema and ripe plantain.
              </p>
              <p>About 2,350 miles north-west, on a boulevard in Los Angeles, it tastes the same.</p>
            </div>
          </div>
        </div>
      </div>

      <DuskScene />

      {/* Words on the menu */}
      <div className="wrap grid gap-x-[clamp(2rem,7vw,8rem)] gap-y-10 pb-[clamp(4rem,8vw,8rem)] pt-[clamp(4rem,9vw,9rem)] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          <p data-reveal className="label mb-6 text-paper/70">
            A short glossary
          </p>
          <h3 data-split className="display text-[length:var(--text-heading)]">
            Words you will meet <em>on the menu</em>
          </h3>
        </div>
        <dl className="border-t border-paper/25">
          {glossary.map((entry, index) => (
            <div
              key={entry.term}
              data-build={index % 2 ? "right" : "left"}
              className="group grid gap-x-10 gap-y-2 border-b border-paper/25 py-6 transition-colors duration-500 hover:border-paper sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-baseline"
            >
              <dt className="display text-[clamp(2.1rem,3.4vw,3.5rem)] transition-transform duration-700 ease-[var(--ease-out)] group-hover:translate-x-3">
                <em>{entry.term}</em>
              </dt>
              <dd className="max-w-[40ch] text-paper/80">{entry.meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
