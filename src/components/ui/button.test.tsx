import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("renders a default button that handles clicks", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    await userEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(button).toHaveAttribute("data-slot", "button");
    expect(button).toHaveClass("bg-primary", "h-8");
  });

  it.each([
    ["outline", "border-border"],
    ["secondary", "bg-secondary"],
    ["ghost", "hover:bg-muted"],
    ["destructive", "border-destructive"],
    ["link", "underline-offset-4"],
  ] as const)("applies the %s variant", (variant, expected) => {
    render(<Button variant={variant}>Go</Button>);

    expect(screen.getByRole("button")).toHaveClass(expected);
  });

  it.each([
    ["sm", "h-7"],
    ["lg", "h-10"],
    ["icon", "size-8"],
  ] as const)("applies the %s size", (size, expected) => {
    render(
      <Button
        size={size}
        aria-label="Go"
      />
    );

    expect(screen.getByRole("button", { name: "Go" })).toHaveClass(expected);
  });

  it("draws an opaque focus ring with an offset (MASTERPLAN 2.4)", () => {
    render(<Button>Go</Button>);

    expect(screen.getByRole("button")).toHaveClass(
      "focus-visible:ring-ring",
      "focus-visible:ring-offset-2"
    );
  });
});
