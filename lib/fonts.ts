import { Instrument_Serif, Manrope } from "next/font/google";

/**
 * Two voices. A narrow, high-contrast serif for everything that is read as a title (the
 * name of the house, the dishes, the prices), with its italic for the words a headline
 * leans on; and a quiet sans for the small print.
 */
export const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

export const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const fontClasses = `${instrument.variable} ${manrope.variable}`;
