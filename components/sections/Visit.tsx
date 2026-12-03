import Image from "next/image";
import images from "@/content/images.generated.json";
import { business } from "@/content/business";
import { OpenStatus } from "@/components/ui/OpenStatus";

/** Where, when, and how to get here. */
export function Visit() {
  const street = images.street;
  return (
    <section id="visit" className="bg-paper">
      {/* Extra room at the bottom: the footer's arch rises over it. */}
      <div className="wrap pb-[clamp(8rem,20vw,21rem)] pt-[clamp(6rem,12vw,12rem)]">
        <div className="grid gap-x-[clamp(2rem,7vw,8rem)] gap-y-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div>
            <p data-reveal className="label mb-6 flex items-center gap-3 text-brick">
              <span className="inline-block h-px w-10 bg-current" />
              Visit
            </p>
            <h2 data-split className="display text-[length:var(--text-title)]">
              Find the arches <em>on MLK.</em>
            </h2>
          </div>
          <div data-build="right" className="flex flex-wrap gap-3 self-end">
            <a
              href={business.directions}
              target="_blank"
              rel="noopener noreferrer"
              data-magnetic
              className="btn label rounded-full bg-brick px-7 py-4 text-paper"
            >
              Get directions
            </a>
            <a
              href={business.phone.href}
              data-magnetic
              className="btn label rounded-full border border-ink/30 px-7 py-4"
            >
              Call {business.phone.display}
            </a>
          </div>
        </div>

        {/* The house from across the boulevard, in one wide arch */}
        <div
          data-focus
          data-grow
          className="arch relative mt-[clamp(3rem,7vw,7rem)] aspect-[4/3] w-full bg-sand sm:aspect-[16/9] lg:aspect-[21/9]"
        >
          <div data-parallax="9" className="absolute inset-x-0 -inset-y-[12%]">
            <Image
              src={street.src}
              alt="Paseo San Miguel seen from across Martin Luther King Jr. Blvd: a low brick building with arched windows, cypress trees and a palm behind it."
              fill
              sizes="100vw"
              placeholder="blur"
              blurDataURL={street.blurDataURL}
              className="object-cover"
              style={{ objectPosition: "50% 72%" }}
            />
          </div>
        </div>

        <dl className="mt-[clamp(3rem,6vw,6rem)] grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          <div data-build="left" data-rule className="rule pt-6">
            <dt className="label mb-4 text-ink/55">Address</dt>
            <dd className="font-display text-[length:var(--text-heading)] leading-[1.15]">
              <a href={business.directions} target="_blank" rel="noopener noreferrer" className="link">
                {business.address.street}
              </a>
              <br />
              {business.address.city}, {business.address.state} {business.address.zip}
            </dd>
          </div>

          <div data-build="down" data-delay="0.08" data-rule className="rule pt-6">
            <dt className="label mb-4 text-ink/55">Hours</dt>
            <dd>
              <span className="block font-display text-[length:var(--text-heading)] leading-[1.15]">
                {business.hours.days}
                <br />
                {business.hours.label}
              </span>
              <OpenStatus className="label mt-4 text-ink/70" />
            </dd>
          </div>

          <div data-build="up" data-delay="0.16" data-rule className="rule pt-6">
            <dt className="label mb-4 text-ink/55">Phone</dt>
            <dd className="font-display text-[length:var(--text-heading)] leading-[1.15]">
              <a href={business.phone.href} className="link">
                {business.phone.display}
              </a>
            </dd>
          </div>

          <div data-build="right" data-delay="0.24" data-rule className="rule pt-6">
            <dt className="label mb-4 text-ink/55">Good to know</dt>
            <dd>
              <ul className="space-y-1.5 text-ink/80">
                {business.services.map((service) => (
                  <li key={service}>{service}</li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
