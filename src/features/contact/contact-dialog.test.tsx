import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LINKEDIN_URL } from "@/components/layout/site-links";
import { ContactDialog } from "@/features/contact/contact-dialog";
import { resetTurnstileLoader } from "@/features/contact/turnstile/turnstile-widget";
import { renderWithIntl } from "@/test/intl";
import { installFakeTurnstile, removeFakeTurnstile } from "@/test/turnstile";

import type * as NextNavigation from "next/navigation";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  usePathname: (): string => "/en",
}));

afterEach(() => {
  removeFakeTurnstile();
  resetTurnstileLoader();
});

describe("ContactDialog", () => {
  it("is a link to LinkedIn before JavaScript runs", async () => {
    await renderWithIntl(<ContactDialog />, "pt");

    const trigger = screen.getByRole("link", { name: "Fale comigo" });
    expect(trigger).toHaveAttribute("href", LINKEDIN_URL);
  });

  it("opens the form and closes when the privacy link is followed", async () => {
    installFakeTurnstile();
    const user = userEvent.setup();
    await renderWithIntl(<ContactDialog />);

    await user.click(screen.getByRole("link", { name: "Contact Me" }));

    const dialog = await screen.findByRole("dialog", { name: "Say hello" });
    expect(dialog).toHaveAccessibleDescription(
      "Send me a message and I will reply by email. Prefer your own mail app? Copy my address."
    );
    const privacy = await screen.findByRole("link", { name: "Privacy notice" });
    privacy.addEventListener("click", (event) => {
      event.preventDefault();
    });
    await user.click(privacy);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can be an icon button with an accessible name", async () => {
    await renderWithIntl(<ContactDialog iconOnly />);

    const trigger = screen.getByRole("link", { name: "Send me a message" });
    expect(trigger).not.toHaveTextContent("Contact Me");
  });
});
