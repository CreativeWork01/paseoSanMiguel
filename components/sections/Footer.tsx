import { business, nav, addressLine } from "@/content/business";
import { ArchMark } from "@/components/ui/ArchMark";

/** The last wall: brick, with the name as wide as the page. */
export function Footer() {
  return (
    <footer className="uncover relative overflow-hidden bg-brick text-paper">
      {/* The brickwork comes in gradually, so the melt above it stays clean. */}
      <div className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,#000_30%)]">
        <div className="bricks absolute inset-0 text-ink opacity-[0.18]" />
      </div>

      <div className="wrap relative pb-8 pt-[clamp(5rem,9vw,9rem)]">
        <div data-uncover className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <ArchMark className="h-10 w-auto" />
            <p className="mt-6 max-w-[22ch] font-display text-[length:var(--text-heading)] font-light leading-[1.1]">
              Platillos auténticos salvadoreños. <em>Gracias por su preferencia.</em>
            </p>
          </div>

          <div>
            <p className="label mb-4 text-paper/65">Find us</p>
            <p>
              <a href={business.directions} target="_blank" rel="noopener noreferrer" className="link">
                {addressLine}
              </a>
            </p>
            <p className="mt-3">
              {business.hours.days}, {business.hours.label}
            </p>
            <p className="mt-3">
              <a href={business.phone.href} className="link">
                {business.phone.display}
              </a>
            </p>
            {business.facebook && (
              <p className="mt-3">
                <a href={business.facebook} target="_blank" rel="noopener noreferrer" className="link">
                  Facebook
                </a>
              </p>
            )}
          </div>

          <nav aria-label="Footer">
            <p className="label mb-4 text-paper/65">On this page</p>
            <ul className="space-y-2">
              {nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="link">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p
          aria-hidden="true"
          data-uncover
          className="display mt-[clamp(2rem,5vw,5rem)] whitespace-nowrap pb-[0.12em] text-center text-[min(13.2vw,13.5rem)] leading-[1.05]"
        >
          Paseo San Miguel
        </p>

        <div className="label mt-10 flex flex-wrap justify-between gap-x-8 gap-y-3 border-t border-paper/25 pt-6 text-paper/75">
          <p>
            © {new Date().getFullYear()} {business.legalName}
          </p>
          <a href="#top" className="link">
            Back to the street ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
