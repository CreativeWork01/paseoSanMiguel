import { Archivo, Cormorant_Garamond, Manrope } from "next/font/google";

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

/**
 * Version two's headline face: a heavy grotesque with a width axis, set in capitals. Not
 * preloaded: only /v2 uses it.
 */
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
  preload: false,
});

export const fontClasses = `${cormorant.variable} ${manrope.variable} ${archivo.variable}`;
