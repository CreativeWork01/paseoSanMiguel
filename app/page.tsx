import { business } from "@/content/business";
import { menu } from "@/content/menu";
import { Atmosphere } from "@/components/Atmosphere";
import { Cursor } from "@/components/Cursor";
import { Curtain } from "@/components/Curtain";
import { Melt } from "@/components/ui/Melt";
import { Rise } from "@/components/ui/Rise";
import { Header } from "@/components/Header";
import { ScrollFx } from "@/components/ScrollFx";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Hero } from "@/components/sections/Hero";
import { Welcome } from "@/components/sections/Welcome";
import { Pupusas } from "@/components/sections/Pupusas";
import { Menu } from "@/components/sections/Menu";
import { Inside } from "@/components/sections/Inside";
import { House } from "@/components/sections/House";
import { ElSalvador } from "@/components/sections/ElSalvador";
import { Visit } from "@/components/sections/Visit";
import { Footer } from "@/components/sections/Footer";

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

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Curtain />
      <SmoothScroll />
      <Header />
      {/* The brick of the footer lies under the whole page; the page lifts off it at the end. */}
      <div className="bg-brick">
        {/* How one section gives way to the next, top to bottom:
              street → welcome     the room dissolves into paper (Welcome)
              pupusas → menu       paper deepens to sand behind the drifting words (Pupusas)
              menu → inside        a dark wall rises with an arched window in it; the window grows until you are inside (Inside, lib/archWindow)
              inside → house       the room steps back and the photographs glide in (Inside, House)
              house → El Salvador  the gallery holds still and is covered by a rising arch (House, Rise)
              night → visit        night melts back into morning paper (Melt)
              visit → footer       the page lifts off the brick wall underneath (.uncover) */}
        <main className="relative z-10 rounded-b-[clamp(2rem,6vw,6rem)] bg-paper shadow-[0_40px_80px_-30px_rgb(32_23_20/0.6)] [overflow:clip]">
          <Hero />
          <Welcome />
          <Pupusas />
          <Menu />
          <Rise color="var(--ember)">
            <Inside />
            <House />
          </Rise>
          <Rise color="var(--anil)" rim="var(--paper)" overlap>
            <ElSalvador />
          </Rise>
          <Melt colors="var(--night) 0%, #4c426f 26%, #c98764 56%, #f1cfa9 80%, var(--paper) 100%" className="h-[55vh]" />
          <Visit />
        </main>
        <Footer />
      </div>
      <Atmosphere />
      <Cursor />
      {/* Last on purpose: it measures the page after every section has set itself up. */}
      <ScrollFx />
    </>
  );
}
