import type { Metadata } from "next";
import { VersionTwo } from "@/components/v2/VersionTwo";

/** The home page's other hero, kept to compare; not for search engines. */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  robots: { index: false },
};

/** Version two with the hero's video played by the scroll instead of by itself. */
export default function Page() {
  return <VersionTwo />;
}
