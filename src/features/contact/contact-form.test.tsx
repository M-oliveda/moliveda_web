import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContactForm, turnstileSiteKey } from "@/features/contact/contact-form";
import {
  resetTurnstileLoader,
  TURNSTILE_TEST_SITE_KEY,
} from "@/features/contact/turnstile/turnstile-widget";
import { renderWithIntl } from "@/test/intl";
import { server, setupMswServer } from "@/test/msw";
import { installFakeTurnstile, removeFakeTurnstile } from "@/test/turnstile";
import type { IFakeTurnstile } from "@/test/turnstile";

import type { UserEvent } from "@testing-library/user-event";
import type * as NextNavigation from "next/navigation";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  usePathname: (): string => "/en/skills",
}));

setupMswServer();

const API = "*/api/v1/contact";

afterEach(() => {
  removeFakeTurnstile();
  resetTurnstileLoader();
});

function answer(body: Record<string, unknown>, status = 200): Request[] {
  const seen: Request[] = [];
  server.use(
    http.post(API, ({ request }) => {
      seen.push(request.clone());
      return HttpResponse.json(body, { status });
    })
  );
  return seen;
}

// `null`: the widget never solves (a visitor who has not passed it yet).
async function renderForm(
  token: string | null = "token-1"
): Promise<{ user: UserEvent; fake: IFakeTurnstile; onNavigate: () => void }> {
  const fake = installFakeTurnstile(token ?? undefined);
  const onNavigate = vi.fn();
  const user = userEvent.setup();
  await renderWithIntl(<ContactForm onNavigate={onNavigate} />);
  await act(async () => {
    await Promise.resolve();
  });
  return { user, fake, onNavigate };
}

async function fill(user: UserEvent): Promise<void> {
  await user.type(screen.getByRole("textbox", { name: "Your name" }), "Ana");
  await user.type(
    screen.getByRole("textbox", { name: "Your email" }),
    "ana@example.com"
  );
  await user.type(
    screen.getByRole("textbox", { name: "Message" }),
    "I would like to talk about a project."
  );
}

describe("ContactForm", () => {
  it("sends the message and shows the sent state", async () => {
    const seen = answer({ status: "sent", id: "re_1" });
    const { user } = await renderForm();
    await fill(user);

    await user.click(screen.getByRole("button", { name: "Send" }));

    const heading = await screen.findByRole("heading", {
      name: "Message sent",
    });
    expect(heading).toHaveFocus();
    const body = (await seen[0]!.json()) as Record<string, unknown>;
    expect(body).toMatchObject({
      name: "Ana",
      email: "ana@example.com",
      locale: "en",
      website: "",
      turnstileToken: "token-1",
    });
    expect(body.submissionId).toMatch(/^[0-9a-f-]{36}$/);

    await user.click(
      screen.getByRole("button", { name: "Send another message" })
    );
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue("");
  });

  it("sends what a bot typed in the hidden field", async () => {
    const seen = answer({ status: "sent", id: "fake" });
    const { user } = await renderForm();
    await fill(user);
    const honeypot =
      document.querySelector<HTMLInputElement>("#contact-website");
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    await user.type(honeypot!, "https://spam.test");

    await user.click(screen.getByRole("button", { name: "Send" }));

    await screen.findByRole("heading", { name: "Message sent" });
    expect(await seen[0]!.json()).toMatchObject({
      website: "https://spam.test",
    });
  });

  it("shows the email address and links to the privacy notice", async () => {
    const { user, onNavigate } = await renderForm();

    expect(screen.getByText("maurioliveda@gmail.com")).toBeInTheDocument();
    const privacy = screen.getByRole("link", { name: "Privacy notice" });
    expect(privacy).toHaveAttribute("href", "/en/privacy");
    privacy.addEventListener("click", (event) => {
      event.preventDefault();
    });
    await user.click(privacy);
    expect(onNavigate).toHaveBeenCalledOnce();
  });

  it("checks the fields before sending and focuses the first invalid one", async () => {
    const seen = answer({ status: "sent", id: "re_1" });
    const { user } = await renderForm();
    await user.type(
      screen.getByRole("textbox", { name: "Your email" }),
      "ana@"
    );

    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Check the highlighted fields."
    );
    const name = screen.getByRole("textbox", { name: "Your name" });
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(
      "Enter your name, on one line (up to 100 characters)."
    );
    expect(
      screen.getByRole("textbox", { name: "Message" })
    ).toHaveAccessibleDescription(
      "Write at least 10 characters (up to 4,000). At least 10 characters."
    );
    expect(seen).toHaveLength(0);
  });

  it("asks for the security check when there is no token yet", async () => {
    const seen = answer({ status: "sent", id: "re_1" });
    const { user } = await renderForm(null);
    await fill(user);

    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Complete the security check, then send again."
    );
    expect(seen).toHaveLength(0);
  });

  it("marks the fields the server refused and keeps the text", async () => {
    answer({ status: "invalid", fields: ["message", "email"] }, 400);
    const { user, fake } = await renderForm();
    await fill(user);

    await user.click(screen.getByRole("button", { name: "Send" }));

    const email = screen.getByRole("textbox", { name: "Your email" });
    await waitFor(() => {
      expect(email).toHaveFocus();
    });
    expect(email).toHaveValue("ana@example.com");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(fake.reset).toHaveBeenCalled();
  });

  it("keeps focus when the server lists no visitor field", async () => {
    answer({ status: "invalid", fields: [] }, 400);
    const { user } = await renderForm();
    await fill(user);

    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Check the highlighted fields."
    );
  });

  it.each([
    [
      { status: "error", code: "rate_limited", retryAfterSeconds: 540 },
      429,
      "Try again in 9 minutes.",
    ],
    [
      { status: "error", code: "rate_limited", retryAfterSeconds: 5 },
      429,
      "Try again in 1 minute.",
    ],
    [
      { status: "error", code: "turnstile_failed" },
      403,
      "Complete the security check, then send again.",
    ],
    [
      { status: "error", code: "send_failed" },
      502,
      "The message could not be sent right now.",
    ],
  ])("explains %j", async (body, status, text) => {
    answer(body, status);
    const { user, fake } = await renderForm();
    await fill(user);

    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(text);
    expect(fake.reset).toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue(
      "I would like to talk about a project."
    );
  });

  it("says so when the network is down", async () => {
    server.use(http.post(API, () => HttpResponse.error()));
    const { user } = await renderForm();
    await fill(user);

    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You seem to be offline."
    );
  });

  it("offers the email when the security check cannot load", async () => {
    const { fake } = await renderForm();

    act(() => {
      fake.options()["error-callback"]("200500");
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The security check could not load."
    );
  });

  it("disables the button while sending", async () => {
    let release: () => void = () => undefined;
    server.use(
      http.post(API, async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json({ status: "sent", id: "re_1" });
      })
    );
    const { user } = await renderForm();
    await fill(user);

    await user.click(screen.getByRole("button", { name: "Send" }));

    const sending = await screen.findByRole("button", { name: /Sending/ });
    expect(sending).toBeDisabled();
    release();
    expect(
      await screen.findByRole("heading", { name: "Message sent" })
    ).toBeInTheDocument();
  });
});

describe("turnstileSiteKey", () => {
  it("uses the build's key, or the test key without one", () => {
    expect(turnstileSiteKey("0x4AAA")).toBe("0x4AAA");
    expect(turnstileSiteKey("")).toBe(TURNSTILE_TEST_SITE_KEY);
    expect(turnstileSiteKey(undefined)).toBe(TURNSTILE_TEST_SITE_KEY);
    expect(turnstileSiteKey()).toBe(TURNSTILE_TEST_SITE_KEY);
  });
});
