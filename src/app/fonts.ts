import { Space_Grotesk } from "next/font/google";

/**
 * Space Grotesk, the only UI font (DESIGN.md 1). next/font downloads it at
 * build time and serves it with the site, so browsers never call Google.
 * `latin-ext` covers the accents the four locales need (MASTERPLAN 2.4).
 */
export const spaceGrotesk = Space_Grotesk({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});
