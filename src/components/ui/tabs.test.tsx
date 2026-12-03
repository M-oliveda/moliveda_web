import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  tabsListVariants,
} from "@/components/ui/tabs";

describe("Tabs", () => {
  it("shows the panel of the selected tab", async () => {
    render(
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="frontend">Frontend</TabsTrigger>
        </TabsList>
        <TabsContent value="all">Every skill</TabsContent>
        <TabsContent value="frontend">React</TabsContent>
      </Tabs>
    );

    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Every skill");

    await userEvent.click(screen.getByRole("tab", { name: "Frontend" }));

    expect(screen.getByRole("tabpanel")).toHaveTextContent("React");
    // The focusable panel draws the opaque ring (MASTERPLAN 2.4).
    expect(screen.getByRole("tabpanel")).toHaveClass(
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
      "focus-visible:ring-offset-2"
    );
    expect(screen.getByRole("tablist")).toHaveAttribute(
      "data-variant",
      "default"
    );
  });

  it("supports the line list and vertical orientation", () => {
    render(
      <Tabs
        defaultValue="a"
        orientation="vertical"
        data-testid="tabs"
      >
        <TabsList variant="line">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
      </Tabs>
    );

    expect(screen.getByTestId("tabs")).toHaveAttribute(
      "data-orientation",
      "vertical"
    );
    expect(screen.getByRole("tablist")).toHaveAttribute("data-variant", "line");
    expect(tabsListVariants({ variant: "line" })).toContain("bg-transparent");
  });
});
