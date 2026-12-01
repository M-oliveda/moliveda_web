import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SkillIcon } from "@/components/layout/skill-icon";
import { BRAND_ICONS, FLAG_ICONS, GENERIC_ICONS } from "@/i18n/content-schema";

describe("SkillIcon", () => {
  it.each(BRAND_ICONS)("draws the %s mark in the current color", (icon) => {
    const { container } = render(<SkillIcon icon={icon} />);

    const svg = container.querySelector(`svg[data-skill-icon="${icon}"]`);
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("fill-current");
    // A path starts with a moveto command, absolute (M) or relative (m).
    expect(svg?.querySelector("path")?.getAttribute("d")).toMatch(/^[Mm]/);
  });

  it.each(GENERIC_ICONS)("draws the %s icon from lucide", (icon) => {
    const { container } = render(
      <SkillIcon
        icon={icon}
        className="text-muted-foreground"
      />
    );

    const svg = container.querySelector(`svg[data-skill-icon="${icon}"]`);
    expect(svg).toHaveClass("lucide", "text-muted-foreground");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it.each(FLAG_ICONS)("shows the %s flag as a decorative image", (icon) => {
    const { container } = render(<SkillIcon icon={icon} />);

    const flag = container.querySelector<HTMLElement>(
      `span[data-skill-icon="${icon}"]`
    );
    expect(flag).toHaveAttribute("aria-hidden", "true");
    expect(flag?.style.backgroundImage).toMatch(/^url\(/);
  });
});
