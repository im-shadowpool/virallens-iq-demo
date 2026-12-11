import { Bricolage_Grotesque, Source_Serif_4 } from "next/font/google";

/**
 * Fonts for the homepage and auth pages only (the dashboard keeps Geist alone).
 * - Bricolage Grotesque: display headings and the wordmark. Its optical size and width axes let
 *   the giant footer wordmark run condensed while headings stay at their natural width.
 * - Source Serif 4: only the text printed on the paper sheets, so a page reads like a document.
 */
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  axes: ["opsz", "wdth"],
  display: "swap",
});

const paper = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  axes: ["opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

export const siteFontVariables = `${display.variable} ${paper.variable}`;
