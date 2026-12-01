import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

describe("Collapsible", () => {
  it("shows the panel when the trigger is pressed", async () => {
    render(
      <Collapsible>
        <CollapsibleTrigger>Coursework</CollapsibleTrigger>
        <CollapsibleContent>Algorithms</CollapsibleContent>
      </Collapsible>
    );

    const trigger = screen.getByRole("button", { name: "Coursework" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Algorithms")).not.toBeInTheDocument();

    await userEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Algorithms")).toHaveAttribute(
      "data-slot",
      "collapsible-content"
    );
  });
});
