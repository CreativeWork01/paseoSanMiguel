import { business } from "@/content/business";
import { menu } from "@/content/menu";
import { VersionTwo } from "@/components/v2/VersionTwo";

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
 * The home page: version two of the site, with the hero's film playing by itself.
 * (Earlier versions are kept for comparison at /v2, the same with the hero played by the
 * scroll, and /v1, the first design.)
 */
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <VersionTwo film />
    </>
  );
}
