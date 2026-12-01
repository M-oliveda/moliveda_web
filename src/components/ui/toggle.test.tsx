import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Toggle, toggleVariants } from "@/components/ui/toggle";

describe("Toggle", () => {
  it("switches its pressed state on click", async () => {
    render(<Toggle aria-label="Bold" />);

    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAttribute("data-slot", "toggle");
  });

  it("applies variants and sizes", () => {
    render(
      <Toggle
        variant="outline"
        size="sm"
        aria-label="Italic"
      />
    );

    expect(screen.getByRole("button", { name: "Italic" })).toHaveClass(
      "border-border",
      "h-7"
    );
  });

  it("exposes the variants for links styled as toggles", () => {
    expect(toggleVariants({ variant: "destructive", size: "lg" })).toContain(
      "text-foreground"
    );
    expect(toggleVariants()).toContain("focus-visible:ring-offset-2");
  });
});
