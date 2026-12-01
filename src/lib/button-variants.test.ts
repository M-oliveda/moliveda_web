import { describe, expect, it } from "vitest";

import { buttonVariants } from "@/lib/button-variants";

describe("buttonVariants", () => {
  it("defaults to the primary, default-size button", () => {
    expect(buttonVariants()).toContain("bg-primary");
    expect(buttonVariants()).toContain("h-8");
  });

  it("keeps destructive text in the foreground color (MASTERPLAN 2.4)", () => {
    const classes = buttonVariants({ variant: "destructive" });

    expect(classes.split(" ")).toEqual(
      expect.arrayContaining(["text-foreground", "border-destructive"])
    );
  });
});
