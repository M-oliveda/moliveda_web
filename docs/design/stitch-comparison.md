# Design comparison against Stitch

Phase 8 review of the built site against the Stitch reference screens recorded in `MASTERPLAN.md` (Phase 4 and Phase 5 decisions). No new Stitch screens were generated. Done on 2026-12-02.

## Method

- **Reference:** the Stitch project "Modern Portfolio Design System" (`12380667643211777023`), downloaded with the Stitch MCP tools. Stitch is a layout reference only (`AGENTS.md`, Mandatory Rule 5): its sample names, text and metrics are never compared or copied.
- **Site:** the visual baselines in `e2e/visual.spec.ts-snapshots/` (production build, Chromium, 1440 and 390 px, light and dark, all locales), which `e2e/visual.spec.ts` keeps current.
- Each screen was compared by eye for layout, hierarchy, components and states. Colors, fonts and icons come from `DESIGN.md` tokens and `lucide-react` by design, so differences there are not listed.

| Page or state    | Stitch screens                                                          | Site snapshots                                           |
| ---------------- | ----------------------------------------------------------------------- | -------------------------------------------------------- |
| About            | `9e61f20b…` (desktop), `8fa7f3e4…` (desktop dark), `abb6e819…` (mobile) | `en-about-{light,dark}-{1440,390}`, `fr-about-light-390` |
| Experience       | `d75dd07f…` (desktop)                                                   | `en-experience-light-1440`                               |
| Education        | `16282842…` (desktop)                                                   | `en-education-light-1440`                                |
| Skills & Contact | `d29c590f…` (desktop)                                                   | `en-skills-light-1440`, `pt-skills-light-390`            |
| Privacy notice   | `70ad9c3c…` (desktop light)                                             | `en-privacy-light-1440`                                  |
| Mobile header    | `abb6e819…`                                                             | 390 px header in `en`, `es` (dark), `pt`, `fr`           |

## What matches

- **Shell:** the profile sidebar (photo, "Open to remote work" badge, name, title, location, primary track card, social links, Download CV and email buttons) from `lg`, the top bar with the four sections and Contact Me, the theme toggle, and the mobile bottom navigation.
- **About:** centered page title with the "View experience" pill, divider, "About" with the "Profile overview" eyebrow, summary and key-skill chips.
- **Experience:** eyebrow and title, a vertical timeline with an icon per entry, cards with role, company, location, dates, bullets and technology tags, and the closing contact card.
- **Education:** eyebrow and title, entry cards with an icon, dates, status badge and the expandable "Academic scope and focus areas" panel, a side card, and the "Active independent studies" card.
- **Skills:** "Core proficiencies" eyebrow, the tabs, level badges, the "Available for new projects" badge and the "Let's build something good" call to action.
- **Privacy notice:** the same sections in the same order (responsible party, what is collected, retention, providers, rights with the data-request box, cookies table, licensing, questions card).
- **Dark theme:** the About dark screen's structure carries over; colors come from the dark tokens in `DESIGN.md`.

## Differences already recorded

These are deliberate and have a recorded reason, so they need no action.

| Difference                                                                                                            | Where            | Recorded in                                  |
| --------------------------------------------------------------------------------------------------------------------- | ---------------- | -------------------------------------------- |
| No metric cards ("99.8%", "< 85ms", "Strict"), no "years of experience" chip, no skill years                          | About, Skills    | D5; Appendix B "Copy from the Stitch design" |
| No "Signature craft" card; "Primary track: Full Stack Engineering" instead                                            | Sidebar          | Appendix B                                   |
| No avatar button at the top right; the language switcher sits in the top bar                                          | Top bar          | Phase 4 decisions                            |
| No campus photo, "Foundational principles", verification or quote cards; an "Institutions and providers" card instead | Education        | A6, Phase 4 decisions, Appendix B            |
| Skills open on "All" so every group shows without JavaScript                                                          | Skills           | Phase 5 decisions                            |
| Footer with privacy notice, source code and copyright on every page                                                   | Shell            | 4.2                                          |
| Privacy notice without MIT text, terms of service or response deadlines                                               | Privacy          | Phase 5 decisions                            |
| Copy feedback inline instead of a toast                                                                               | Dialogs, Privacy | Phase 5 decisions                            |

## Differences accepted as built

These had no recorded decision when the comparison was made. The owner reviewed them on 2026-12-02 and accepted the site as built for 1.0.0, so none was changed. The options are kept for a later version; any change still needs approved Stitch screens and the owner's text (`AGENTS.md`, Mandatory Rule 5, and "do not invent facts").

| #   | Finding                                                                                                                                                                                                                                                | Options for a later version                                                                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | **Mobile header truncates at 390 px.** The badge and the name are cut to "Open …" / "Dispo…" and "Mauri…" in every locale and both themes, because the four-flag language switcher takes most of the row. The Stitch mobile screen shows both in full. | Show only the photo (the name is in the card below), drop the badge text and keep its dot, shorten the switcher to the current locale with a menu, or move the switcher as in the Stitch screen ("Read portfolio in" card). |
| F2  | **About has no subtitle under the page title,** and no illustration above it. Every About screen in Stitch (desktop, dark, mobile) has a one-sentence subtitle; there is no message key for one.                                                       | Add a subtitle (owner's text, four locales) or record that the title stands alone. The illustration needs an asset; recording it as dropped is the simple option.                                                           |
| F3  | **The sidebar has no short description** under the title (Stitch: one or two sentences).                                                                                                                                                               | Add one (owner's text) or record it as dropped; the About summary already covers it.                                                                                                                                        |
| F4  | **Experience has no intro paragraph** under the title, and entries show no employment type ("Full-time") or duration ("1 yr 5 mos").                                                                                                                   | The duration can be computed from the stored dates without inventing anything; the intro and type need the owner's text.                                                                                                    |
| F5  | **Skills layout:** Stitch shows one row per skill (name, level on the right); the site shows grouped cards in a two-column grid with icons. The icons are recorded (Phase 5), the grid is not.                                                         | Record the grid as the chosen layout, or switch to rows.                                                                                                                                                                    |
| F6  | **Skills call to action has no email chip.** Stitch shows the address with a Copy button next to Contact Me; the site shows Contact Me only. The copy action exists in the contact dialog and the privacy notice (D17).                                | Add the copy chip here (component exists: `CopyEmailButton`), or record it as dropped.                                                                                                                                      |

## Not compared

- **Dialogs** (contact and resume): there are no visual baselines for them. They were built against the Stitch screens listed in the Phase 5 decisions (`e8ec47da…`, `e5db87ae…`, `ff01af01…`, `b045b4cb…`, `a76c43c0…`) and checked then; they were not compared again here.
- **Mobile Experience, Education and Skills screens** (`c2e56fd9…`, `18311a2e…`, `7d06b893…`) were downloaded but not compared in detail; the desktop findings above apply to them, and F1 affects every mobile page.
- **Privacy mobile and dark** (`cf69e9b6…`, `ebe4f9b7…`): only the desktop light screen was compared.
- Widths other than 1440 and 390 px (the visual baselines). The other widths in `AGENTS.md` (320, 768, 1024, 1920 px) were not part of this comparison.
