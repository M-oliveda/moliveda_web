import { Code, Fingerprint, GraduationCap, SquareTerminal } from "lucide-react";

import type { LucideIcon } from "lucide-react";

/** This repository; the footer links to it as the AGPL source offer. */
export const SOURCE_CODE_URL = "https://github.com/M-oliveda/moliveda_web";

/** Public profiles (MASTERPLAN Appendix B). */
export const GITHUB_URL = "https://github.com/m-oliveda";
export const LINKEDIN_URL = "https://www.linkedin.com/in/moliveda";

/** The owner's photo (All Rights Reserved, `public/profile/`). */
export const PROFILE_IMAGE_SRC = "/profile/profile-image.jpeg";

/**
 * Focus style for links styled by hand: the ring at full opacity on a gap in
 * the page color, so it reaches 3:1 on any surface (MASTERPLAN 2.4).
 */
export const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export type NavKey = "about" | "experience" | "education" | "skills";

export interface INavItem {
  readonly key: NavKey;
  readonly href: "/" | "/experience" | "/education" | "/skills";
  readonly icon: LucideIcon;
}

/** Main navigation, in the order of the Stitch desktop screens. */
export const NAV_ITEMS: readonly INavItem[] = [
  { key: "about", href: "/", icon: Fingerprint },
  { key: "experience", href: "/experience", icon: SquareTerminal },
  { key: "education", href: "/education", icon: GraduationCap },
  { key: "skills", href: "/skills", icon: Code },
];
