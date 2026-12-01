import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LevelBadge } from "@/components/layout/level-badge";
import { MonthRange } from "@/components/layout/month-range";
import { renderWithIntl } from "@/test/intl";

describe("MonthRange", () => {
  it("formats both months for the locale", async () => {
    await renderWithIntl(
      <MonthRange
        start="2024-11"
        end="2026-04"
      />
    );

    expect(screen.getByText("Nov 2024 – Apr 2026")).toBeInTheDocument();
  });

  it("says present for a role that has not ended", async () => {
    await renderWithIntl(
      <MonthRange
        start="2024-06"
        end="present"
      />,
      "es"
    );

    expect(screen.getByText("jun 2024 – Actualidad")).toBeInTheDocument();
  });

  it("marks a planned end date", async () => {
    await renderWithIntl(
      <MonthRange
        start="2024-02"
        end="2027-07"
        expected
        className="text-xs"
      />
    );

    const range = screen.getByText("Feb 2024 – Expected Jul 2027");
    expect(range).toHaveClass("text-xs");
  });
});

describe("LevelBadge", () => {
  it("shows the level as a word in the current locale", async () => {
    await renderWithIntl(<LevelBadge level="native" />, "pt");

    expect(screen.getByText("Nativo")).toHaveAttribute("data-slot", "badge");
  });
});
