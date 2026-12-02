# 0008. Use the owner's origin-ui components on Base UI

- Status: accepted
- Date: 2026-12-02 (recorded; decided in Phase 4)
- Source: `MASTERPLAN.md` D1, D18, A10, A14, 2.4

## Context

The owner maintains a design system, origin-ui, documented in `DESIGN.md`, built as shadcn-style components on Base UI (`@base-ui/react`). Some of its defaults fail WCAG 2.2 AA in light mode (focus ring, status colors as text).

## Decision

Copy the components the site needs from origin-ui into `src/components/ui/`, change them only where 2.4 requires (opaque focus ring with an offset, no `dark:` color overrides, status colors never used as text), and list the changes in each file. Never add `@radix-ui/*`. `npm run check:design` rejects arbitrary colors, `dark:` color prefixes, translucent rings and status-colored text.

## Consequences

- One design language with the owner's other projects; `DESIGN.md` is the single source of truth.
- Copied components do not update by themselves; fixes are ported by hand and the 2.4 fixes should go back into origin-ui.
- Base UI's runtime counts toward the route JavaScript budget (192 kB per page).
