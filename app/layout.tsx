import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/app/globals.css";
import { business } from "@/content/business";
import { fontClasses } from "@/lib/fonts";
import { InlineScript } from "@/components/ui/InlineScript";

const title = `${business.name} · Salvadoran Restaurant in Los Angeles`;

export const metadata: Metadata = {
  metadataBase: new URL(business.siteUrl),
  title,
  description: business.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title,
    description: business.description,
    siteName: business.name,
    locale: "en_US",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Paseo San Miguel from across the boulevard" }],
  },
  twitter: { card: "summary_large_image", title, description: business.description, images: ["/og.jpg"] },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#18110e",
  colorScheme: "light",
};

/**
 * Runs before first paint. Marks the document as JS-capable, makes a reload start at the
 * top (the page opens on its film), and, for visitors who allow motion, starts the opening:
 * "is-loading" keeps the hero dark until its film is in (see "The opening" in globals.css).
 * Hero.tsx ends it; the timer here is the last resort.
 */
const BOOT = `(function(){
var d=document.documentElement;d.classList.add("js");
try{
if("scrollRestoration" in history&&location.hash.length<2){history.scrollRestoration="manual"}
if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&location.hash.length<2){d.classList.add("is-loading");setTimeout(function(){d.classList.remove("is-loading")},10000)}
}catch(e){}
})();`.replace(/\n/g, "");

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontClasses} suppressHydrationWarning>
      <body className="min-h-svh">
        <InlineScript html={BOOT} />
        {children}
      </body>
    </html>
  );
}
