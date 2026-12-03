import { Code, Fingerprint, GraduationCap, SquareTerminal } from "lucide-react";

import type { LucideIcon } from "lucide-react";

/** This repository; the footer links to it as the AGPL source offer. */
export const SOURCE_CODE_URL = "https://github.com/M-oliveda/moliveda_web";

/** Public profiles (MASTERPLAN Appendix B). */
export const GITHUB_URL = "https://github.com/m-oliveda";
export const LINKEDIN_URL = "https://www.linkedin.com/in/moliveda";

/**
 * Public email (D17), kept in two parts so it never appears whole in the HTML;
 * the copy actions and the PDF join it.
 */
export const CONTACT_EMAIL_PARTS = {
  user: "maurioliveda",
  domain: "gmail.com",
} as const;

/** The public email, joined from its parts. */
export function getContactEmail(): string {
  return `${CONTACT_EMAIL_PARTS.user}@${CONTACT_EMAIL_PARTS.domain}`;
}

/** The owner's photo (All Rights Reserved, `public/profile/`). */
export const PROFILE_IMAGE_SRC = "/profile/profile-image.jpeg";

/**
 * Square avatar copies of the photo, cropped from the top and pre-sized to
 * 64 and 128 px. The pages use these instead of the Next.js image optimizer:
 * it fetches the source from the app without the request's headers, so the
 * production origin guard (D34) answers 403 and the photo never loads.
 */
export const PROFILE_AVATAR = {
  src: "/profile/profile-image-64.jpeg",
  srcSet:
    "/profile/profile-image-64.jpeg 1x, /profile/profile-image-128.jpeg 2x",
} as const;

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
