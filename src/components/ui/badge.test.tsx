import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "@/components/ui/badge";

describe("Badge", () => {
  it("renders a span with the default variant", () => {
    render(<Badge>New</Badge>);

    const badge = screen.getByText("New");
    expect(badge.tagName).toBe("SPAN");
    expect(badge).toHaveAttribute("data-slot", "badge");
    expect(badge).toHaveClass("bg-primary");
  });

  it.each([
    ["secondary", "bg-secondary"],
    ["outline", "border-border"],
    ["ghost", "hover:bg-muted"],
    ["link", "underline-offset-4"],
  ] as const)("applies the %s variant", (variant, expected) => {
    render(<Badge variant={variant}>Tag</Badge>);

    expect(screen.getByText("Tag")).toHaveClass(expected);
  });

  it.each(["destructive", "success"] as const)(
    "keeps %s text in the foreground color (MASTERPLAN 2.4)",
    (variant) => {
      render(<Badge variant={variant}>Status</Badge>);

      expect(screen.getByText("Status")).toHaveClass(
        "text-foreground",
        `border-${variant}`
      );
    }
  );

  it("renders another element through the render prop", () => {
    render(<Badge render={<a href="#skills">Skills</a>} />);

    expect(screen.getByRole("link", { name: "Skills" })).toHaveAttribute(
      "data-slot",
      "badge"
    );
  });
});
