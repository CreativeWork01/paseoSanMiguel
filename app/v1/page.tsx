import type { Metadata } from "next";
import { VersionOne } from "@/components/v1/VersionOne";

/** The site as it was before version two became the home page. Kept to compare; not for search engines. */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  robots: { index: false },
};

export default function Page() {
  return <VersionOne />;
}
