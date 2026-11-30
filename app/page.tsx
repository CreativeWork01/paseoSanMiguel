import { business } from "@/content/business";
import { menu } from "@/content/menu";
import { Atmosphere } from "@/components/Atmosphere";
import { Cursor } from "@/components/Cursor";
import { Curtain } from "@/components/Curtain";
import { Header } from "@/components/Header";
import { ScrollFx } from "@/components/ScrollFx";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Melt } from "@/components/ui/Melt";
import { Rise } from "@/components/ui/Rise";
import { Hero } from "@/components/sections/Hero";
import { Dishes } from "@/components/sections/Dishes";
import { Menu } from "@/components/sections/Menu";
import { Inside } from "@/components/sections/Inside";
import { House } from "@/components/sections/House";
import { ElSalvador } from "@/components/sections/ElSalvador";
import { Visit } from "@/components/sections/Visit";
import { Finale } from "@/components/sections/Finale";

const pad = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

/** What search engines read: a schema.org Restaurant with the menu attached. */
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: business.name,
  description: business.description,
  url: business.siteUrl,
  image: `${business.siteUrl}/og.jpg`,
  telephone: "+1-323-294-0201",
  servesCuisine: business.cuisine,
  priceRange: business.priceRange,
  address: {
    "@type": "PostalAddress",
    streetAddress: business.address.street,
    addressLocality: business.address.city,
    addressRegion: business.address.state,
    postalCode: business.address.zip,
    addressCountry: business.address.country,
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: pad(business.hours.opens),
    closes: pad(business.hours.closes),
  },
  hasMenu: {
    "@type": "Menu",
    hasMenuSection: menu.map((section) => ({
      "@type": "MenuSection",
      name: section.title,
      hasMenuItem: section.groups.flatMap((group) =>
        group.items.map((item) => ({
          "@type": "MenuItem",
          name: item.name,
          ...(item.note ? { description: item.note } : {}),
          ...(item.price ? { offers: { "@type": "Offer", price: item.price, priceCurrency: "USD" } } : {}),
        })),
      ),
    })),
  },
};

/**
 * The page. It opens with a film of the walk from the street to the counter (Hero); then
 * you are at your table, and seven dishes are put together in front of you (Dishes).
 *
 * How one part gives way to the next, top to bottom:
 *
 *   hero → table          the film is a sheet with rounded corners: it lifts off the tablecloth
 *   table → menu          the last dish stays on the table while the menu rises over it with an arch (Rise)
 *   menu → inside         a dark wall rises with an arched window in it; the window grows until you are inside (Inside, lib/archWindow)
 *   inside → house        the room steps back and the photographs glide in (Inside, House)
 *   house → El Salvador   the gallery holds still and is covered by a rising arch (House, Rise)
 *   night → visit         night melts back into morning paper (Melt)
 *   visit → finale        the dark rises again with an arch (Rise, Finale)
 */
export default function Home() {
  return (
    <div className="bg-night">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Curtain />
      <SmoothScroll />
      <Header />
      <main className="relative z-10 [overflow:clip]">
        <div className="relative z-20 rounded-b-[clamp(1.5rem,4vw,4rem)] shadow-[0_30px_80px_-30px_rgb(8_14_40/0.7)] [overflow:clip]">
          <Hero />
        </div>
        {/* The tablecloth runs up under the film's rounded corners. */}
        <div className="-mt-[clamp(1.5rem,4vw,4rem)]">
          <Dishes />
        </div>
        <Rise color="var(--sand)">
          <Menu />
        </Rise>
        <Rise color="var(--dusk)">
          <Inside />
          <House />
        </Rise>
        <Rise color="var(--anil)" rim="var(--paper)" overlap>
          <ElSalvador />
        </Rise>
        <Melt colors="var(--night) 0%, #4c426f 26%, #c98764 56%, #f1cfa9 80%, var(--paper) 100%" className="h-[55vh]" />
        <Visit />
        <Rise color="var(--night)">
          <Finale />
        </Rise>
      </main>
      <Atmosphere />
      <Cursor />
      {/* Last on purpose: it measures the page after every section has set itself up. */}
      <ScrollFx />
    </div>
  );
}
