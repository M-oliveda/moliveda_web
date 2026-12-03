import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Separator } from "@/components/ui/separator";

describe("Separator", () => {
  it("is horizontal by default", () => {
    render(<Separator />);

    expect(screen.getByRole("separator")).toHaveAttribute(
      "data-orientation",
      "horizontal"
    );
  });

  it("can be vertical", () => {
    render(<Separator orientation="vertical" />);

    expect(screen.getByRole("separator")).toHaveAttribute(
      "aria-orientation",
      "vertical"
    );
  });
});
