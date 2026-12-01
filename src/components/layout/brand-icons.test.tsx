import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GitHubIcon, LinkedInIcon } from "@/components/layout/brand-icons";

describe.each([
  ["GitHubIcon", GitHubIcon, "0 0 16 16"],
  ["LinkedInIcon", LinkedInIcon, "0 0 256 256"],
])("%s", (_name, Icon, viewBox) => {
  it("draws a decorative mark in the current text color", () => {
    const { container } = render(<Icon className="size-5" />);

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("viewBox", viewBox);
    expect(svg).toHaveAttribute("fill", "currentColor");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg).toHaveClass("size-5");
  });
});
