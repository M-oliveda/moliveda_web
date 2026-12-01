import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import LocaleError from "@/app/[locale]/error";
import LocaleNotFound from "@/app/[locale]/not-found";
import { renderWithIntl } from "@/test/intl";

import type * as NextNavigation from "next/navigation";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  usePathname: (): string => "/fr/missing",
}));

describe("LocaleNotFound", () => {
  it("explains the 404 and links home in the current locale", async () => {
    await renderWithIntl(<LocaleNotFound />, "fr");

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/fr");
  });
});

describe("LocaleError", () => {
  it("shows the digest, never the message, and retries", async () => {
    const retry = vi.fn();
    const error = Object.assign(new Error("database password leaked"), {
      digest: "d1g3st",
    });
    await renderWithIntl(
      <LocaleError
        error={error}
        retry={retry}
      />
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" })
    ).toBeInTheDocument();
    expect(screen.getByText("Error reference: d1g3st")).toBeInTheDocument();
    expect(screen.queryByText(/password/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledOnce();
  });

  it("leaves out the reference when there is no digest", async () => {
    await renderWithIntl(
      <LocaleError
        error="thrown string"
        retry={vi.fn()}
      />
    );

    expect(screen.queryByText(/Error reference/)).not.toBeInTheDocument();
  });
});
