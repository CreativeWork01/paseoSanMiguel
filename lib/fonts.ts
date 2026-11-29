import { Cormorant_Garamond, Manrope } from "next/font/google";

/** A fine, high-contrast serif for headings and dish names; a quiet sans for everything else. */
export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const fontClasses = `${cormorant.variable} ${manrope.variable}`;
