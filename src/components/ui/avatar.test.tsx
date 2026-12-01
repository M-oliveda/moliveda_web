import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar";

describe("Avatar", () => {
  it("shows the fallback while the image has not loaded", async () => {
    render(
      <Avatar
        size="lg"
        data-testid="avatar"
      >
        <AvatarImage
          src="/missing.png"
          alt=""
        />
        <AvatarFallback>MO</AvatarFallback>
        <AvatarBadge data-testid="badge" />
      </Avatar>
    );

    expect(await screen.findByText("MO")).toHaveAttribute(
      "data-slot",
      "avatar-fallback"
    );
    expect(screen.getByTestId("avatar")).toHaveAttribute("data-size", "lg");
    expect(screen.getByTestId("badge")).toHaveAttribute(
      "data-slot",
      "avatar-badge"
    );
  });

  it("groups avatars with a count", () => {
    render(
      <AvatarGroup data-testid="group">
        <Avatar>
          <AvatarFallback>A</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+3</AvatarGroupCount>
      </AvatarGroup>
    );

    expect(screen.getByTestId("group")).toHaveAttribute(
      "data-slot",
      "avatar-group"
    );
    expect(screen.getByText("+3")).toHaveAttribute(
      "data-slot",
      "avatar-group-count"
    );
  });
});
