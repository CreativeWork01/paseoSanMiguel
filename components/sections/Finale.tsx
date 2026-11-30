import { business, addressLine } from "@/content/business";
import { OpenStatus } from "@/components/ui/OpenStatus";

const links = [
  { label: "The table", href: "#table" },
  { label: "Menu", href: "#menu" },
  { label: "The house", href: "#house" },
  { label: "El Salvador", href: "#el-salvador" },
  { label: "Visit", href: "#visit" },
];

/**
 * The end of the page, and its footer: the wall of the house, late, with sparks from the
 * griddle in the air (see Atmosphere). Everything a guest needs to get here is on it in
 * plain text.
 */
export function Finale() {
  return (
    <footer data-air="embers" className="relative flex min-h-lvh flex-col justify-between bg-night text-paper">
      {/* The brickwork of the wall, fading out towards the top and the bottom. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,#000_30%,#000_70%,transparent)]">
        <div className="bricks absolute inset-0 text-paper opacity-[0.04]" />
      </div>
      <div className="wrap relative pt-[clamp(6rem,14vh,10rem)]">
        <p className="label mb-6 flex items-center gap-3 text-maiz">
          <span className="inline-block h-px w-10 bg-current" />
          {business.hours.days} · {business.hours.label}
        </p>
        <h2 data-split className="display max-w-[10ch] text-[clamp(3rem,min(11vw,22vh),14rem)]">
          Come <em>hungry.</em>
        </h2>
      </div>

      <div className="wrap relative pb-8 pt-16">
        <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,3fr)_minmax(0,2fr)]">
          <div data-build="left">
            <p className="label mb-4 text-paper/60">Find us</p>
            <p className="display text-[length:var(--text-heading)]">
              <a href={business.directions} target="_blank" rel="noopener noreferrer" className="link">
                {business.address.street}
              </a>
            </p>
            <p className="mt-2 text-paper/80">
              {business.address.city}, {business.address.state} {business.address.zip}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={business.directions}
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                className="btn label rounded-full bg-paper px-7 py-4 text-ink [--btn-fill:var(--maiz)] [--btn-ink:var(--ink)]"
              >
                Get directions
              </a>
              <a
                href={business.phone.href}
                data-magnetic
                className="btn label rounded-full border border-paper/50 px-7 py-4 [--btn-fill:var(--paper)] [--btn-ink:var(--ink)]"
              >
                Call {business.phone.display}
              </a>
            </div>
          </div>

          <div data-build="up" data-delay="0.08">
            <p className="label mb-4 text-paper/60">Hours</p>
            <p className="display text-[length:var(--text-heading)]">
              {business.hours.days}
              <br />
              {business.hours.label}
            </p>
            <OpenStatus className="label mt-4 text-paper/80" />
          </div>

          <div data-build="up" data-delay="0.16">
            <p className="label mb-4 text-paper/60">Good to know</p>
            <ul className="space-y-1.5 text-paper/85">
              {business.services.map((service) => (
                <li key={service}>{service}</li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer" data-build="right" data-delay="0.24">
            <p className="label mb-4 text-paper/60">On this page</p>
            <ul className="space-y-2">
              {links.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="link">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="label mt-14 flex flex-wrap justify-between gap-x-8 gap-y-3 border-t border-dotted border-paper/35 pt-6 text-paper/70">
          <p>
            © {new Date().getFullYear()} {business.legalName} · {addressLine}
          </p>
          <a href="#top" className="link">
            Back to the street ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
