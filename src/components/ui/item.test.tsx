import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";

describe("Item", () => {
  it("renders a list of items with every part", () => {
    render(
      <ItemGroup>
        <Item
          role="listitem"
          variant="outline"
          size="sm"
        >
          <ItemHeader>Header</ItemHeader>
          <ItemMedia variant="icon">Icon</ItemMedia>
          <ItemContent>
            <ItemTitle>TypeScript</ItemTitle>
            <ItemDescription>Language</ItemDescription>
          </ItemContent>
          <ItemActions>Actions</ItemActions>
          <ItemFooter>Footer</ItemFooter>
        </Item>
        <ItemSeparator />
      </ItemGroup>
    );

    expect(screen.getByRole("list")).toHaveAttribute("data-slot", "item-group");
    expect(screen.getByRole("listitem")).toHaveAttribute("data-slot", "item");
    expect(screen.getByRole("listitem")).toHaveClass("border-border");
    expect(screen.getByRole("separator")).toHaveAttribute(
      "data-slot",
      "item-separator"
    );
    for (const [text, slot] of [
      ["Header", "item-header"],
      ["Icon", "item-media"],
      ["TypeScript", "item-title"],
      ["Language", "item-description"],
      ["Actions", "item-actions"],
      ["Footer", "item-footer"],
    ]) {
      expect(screen.getByText(text ?? "")).toHaveAttribute("data-slot", slot);
    }
    expect(screen.getByText("TypeScript").parentElement).toHaveAttribute(
      "data-slot",
      "item-content"
    );
  });

  it("uses the default variant and renders a link when asked", () => {
    render(
      <Item
        render={<a href="#skills">Skills</a>}
        className="p-6"
      />
    );

    const link = screen.getByRole("link", { name: "Skills" });
    expect(link).toHaveClass("border-transparent", "p-6");
    expect(link).toHaveClass("focus-visible:ring-ring");
  });

  it("uses the default media variant", () => {
    render(<ItemMedia>Media</ItemMedia>);

    expect(screen.getByText("Media")).toHaveAttribute(
      "data-variant",
      "default"
    );
  });
});
