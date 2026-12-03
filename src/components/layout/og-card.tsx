/**
 * The Open Graph card (Phase 6, owner decision: a simple card built from the
 * DESIGN.md tokens). Rendered by `next/og`, which needs inline styles and
 * plain colors, so the brand tokens appear here as hex values.
 */

/** Open Graph and Twitter's large card size. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

const COLORS = {
  background: "#ffffff", // brand-50
  text: "#0b0a09", // brand-950
  secondary: "#5f513f", // brand-600
  surface: "#eae1d6", // brand-100
  accent: "#22323a", // brand-800
  success: "#10b77f", // success
} as const;

export type OgCardProps = Readonly<{
  name: string;
  title: string;
  badge: string;
  site: string;
  locales: string;
}>;

/** Name, title, remote-work badge, site and languages. */
export function OgCard({
  name,
  title,
  badge,
  site,
  locales,
}: OgCardProps): React.JSX.Element {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: COLORS.background,
        borderLeft: `24px solid ${COLORS.accent}`,
        fontFamily: "Space Grotesk",
        color: COLORS.text,
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 28,
          fontWeight: 500,
          color: COLORS.secondary,
        }}
      >
        {site}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            display: "flex",
            fontSize: 96,
            fontWeight: 700,
            letterSpacing: -2,
          }}
        >
          {name}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 44,
            fontWeight: 500,
            color: COLORS.secondary,
          }}
        >
          {title}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "12px 24px",
            borderRadius: 999,
            background: COLORS.surface,
            fontSize: 28,
            fontWeight: 500,
          }}
        >
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: 999,
              background: COLORS.success,
            }}
          />
          {badge}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 28,
            fontWeight: 500,
            color: COLORS.secondary,
          }}
        >
          {locales}
        </div>
      </div>
    </div>
  );
}
