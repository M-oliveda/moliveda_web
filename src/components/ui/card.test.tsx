import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

describe("Card", () => {
  it("renders every part with its slot", () => {
    render(
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Description</CardDescription>
          <CardAction>Action</CardAction>
        </CardHeader>
        <CardContent>Content</CardContent>
        <CardFooter>Footer</CardFooter>
      </Card>
    );

    expect(screen.getByTestId("card")).toHaveAttribute("data-size", "default");
    for (const [text, slot] of [
      ["Title", "card-title"],
      ["Description", "card-description"],
      ["Action", "card-action"],
      ["Content", "card-content"],
      ["Footer", "card-footer"],
    ]) {
      expect(screen.getByText(text ?? "")).toHaveAttribute("data-slot", slot);
    }
    expect(screen.getByText("Title").parentElement).toHaveAttribute(
      "data-slot",
      "card-header"
    );
  });

  it("supports the small size and extra classes", () => {
    render(
      <Card
        size="sm"
        className="p-6"
        data-testid="card"
      />
    );

    expect(screen.getByTestId("card")).toHaveAttribute("data-size", "sm");
    expect(screen.getByTestId("card")).toHaveClass("p-6", "bg-card");
  });
});
