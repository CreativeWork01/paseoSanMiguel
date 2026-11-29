import { Archivo, Cormorant_Garamond, Manrope } from "next/font/google";

/** A fine, high-contrast serif for dish names and the italic words in headlines; a quiet sans for everything else. */
export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

/** The headline face: a heavy grotesque with a width axis, set in capitals. */
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const fontClasses = `${cormorant.variable} ${manrope.variable} ${archivo.variable}`;
