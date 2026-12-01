import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import GlobalError from "@/app/global-error";

// next/font is compiled by Next.js; the test replaces that boundary.
vi.mock("@/app/fonts", () => ({ spaceGrotesk: { variable: "font-var" } }));

describe("GlobalError", () => {
  it("renders its own English document with the digest and a retry", async () => {
    const retry = vi.fn();
    render(
      <GlobalError
        error={Object.assign(new Error("secret"), { digest: "g10bal" })}
        retry={retry}
      />,
      { container: document }
    );

    expect(document.documentElement).toHaveAttribute("lang", "en");
    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" })
    ).toBeInTheDocument();
    expect(screen.getByText("Error reference: g10bal")).toBeInTheDocument();
    expect(screen.queryByText("secret")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledOnce();
  });

  it("leaves out the reference when there is no digest", () => {
    render(
      <GlobalError
        error={new Error("x")}
        retry={vi.fn()}
      />,
      { container: document }
    );

    expect(screen.queryByText(/Error reference/)).not.toBeInTheDocument();
  });
});
