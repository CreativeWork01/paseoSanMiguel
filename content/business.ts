/**
 * Facts about the restaurant. Sources: the owner's Google Business listing (screenshot,
 * November 2026) for address, phone, rating and closing time; MapQuest for the 9–9 hours.
 * Search for TODO(client) to find what the owner should confirm.
 */
export const business = {
  name: "Paseo San Miguel",
  legalName: "Paseo San Miguel Restaurant",
  cuisine: "Salvadoran",
  tagline: "Authentic Salvadoran cooking in South Los Angeles",
  description:
    "Paseo San Miguel is a Salvadoran restaurant on Martin Luther King Jr. Blvd in Los Angeles: pupusas with sixteen fillings, breakfast plates, seafood and soups. Open every day, 9 AM to 9 PM.",
  /** Used for canonical links and share cards. Set NEXT_PUBLIC_SITE_URL when the site has a domain. */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  address: {
    street: "1560 W Martin Luther King Jr Blvd",
    city: "Los Angeles",
    state: "CA",
    zip: "90062",
    country: "US",
  },
  phone: { display: "(323) 294-0201", href: "tel:+13232940201" },
  directions:
    "https://www.google.com/maps/dir/?api=1&destination=Paseo+San+Miguel%2C+1560+W+Martin+Luther+King+Jr+Blvd%2C+Los+Angeles%2C+CA+90062",

  /** Same hours every day. TODO(client): confirm, and tell us about holidays. */
  hours: { opens: 9, closes: 21, label: "9 AM – 9 PM", days: "Every day" },
  timeZone: "America/Los_Angeles",

  /** Google rating as shown on the listing in November 2026. */
  rating: { value: 4.3, count: 2861, source: "Google" },
  priceRange: "$$",

  services: ["Dine-in", "Patio seating", "Takeout", "Parking lot", "High chairs"],

  /**
   * TODO(client): confirm before showing. Found online but not verified:
   * https://www.facebook.com/Paseo-San-Miguel-530677570280021/
   */
  facebook: null as string | null,
} as const;

export const nav = [
  { label: "The table", href: "#table" },
  { label: "Menu", href: "#menu" },
  { label: "The pupusa", href: "#pupusa" },
  { label: "The house", href: "#house" },
  { label: "El Salvador", href: "#el-salvador" },
  { label: "Visit", href: "#visit" },
] as const;

/** One-line address, e.g. for the footer. */
export const addressLine = `${business.address.street}, ${business.address.city}, ${business.address.state} ${business.address.zip}`;
