import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("joins truthy classes and drops falsy ones", () => {
    expect(cn("p-2", false, undefined, ["text-sm", { hidden: true }])).toBe(
      "p-2 text-sm hidden"
    );
  });

  it("lets a later Tailwind class win over a conflicting one", () => {
    expect(cn("p-2 bg-muted", "p-4")).toBe("bg-muted p-4");
  });
});
