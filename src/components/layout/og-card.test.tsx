import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OG_SIZE, OgCard } from "@/components/layout/og-card";

describe("OgCard", () => {
  it("shows the name, title, badge, site and languages", () => {
    render(
      <OgCard
        name="Mauricio Oliveda"
        title="Professional Software Developer"
        badge="Open to remote work"
        site="moliveda.dev"
        locales="EN · ES · PT · FR"
      />
    );

    for (const text of [
      "Mauricio Oliveda",
      "Professional Software Developer",
      "Open to remote work",
      "moliveda.dev",
      "EN · ES · PT · FR",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 });
  });
});
