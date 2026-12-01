import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  loadTurnstile,
  resetTurnstileLoader,
  TURNSTILE_SCRIPT_URL,
  TurnstileWidget,
} from "@/features/contact/turnstile/turnstile-widget";
import type { ITurnstileHandle } from "@/features/contact/turnstile/turnstile-widget";
import { installFakeTurnstile, removeFakeTurnstile } from "@/test/turnstile";

function script(): HTMLScriptElement | null {
  return document.head.querySelector(`script[src="${TURNSTILE_SCRIPT_URL}"]`);
}

afterEach(() => {
  removeFakeTurnstile();
  resetTurnstileLoader();
  script()?.remove();
});

describe("loadTurnstile", () => {
  it("uses the API when the script already ran", async () => {
    const fake = installFakeTurnstile();

    await expect(loadTurnstile()).resolves.toBe(fake);
    expect(script()).toBeNull();
  });

  it("adds the script once and resolves when it loads", async () => {
    const first = loadTurnstile();
    const second = loadTurnstile();
    expect(document.head.querySelectorAll("script")).toHaveLength(1);

    const fake = installFakeTurnstile();
    script()?.dispatchEvent(new Event("load"));

    await expect(first).resolves.toBe(fake);
    await expect(second).resolves.toBe(fake);
  });

  it("rejects when the script fails or installs nothing, then can retry", async () => {
    const failed = loadTurnstile();
    script()?.dispatchEvent(new Event("error"));
    await expect(failed).rejects.toThrow("Turnstile did not load");
    script()?.remove();

    const empty = loadTurnstile();
    script()?.dispatchEvent(new Event("load"));
    await expect(empty).rejects.toThrow("Turnstile did not load");
  });
});

describe("TurnstileWidget", () => {
  it("renders the contact action and passes tokens up", async () => {
    const fake = installFakeTurnstile("token-1");
    const onToken = vi.fn();
    const ref = createRef<ITurnstileHandle>();
    const { unmount } = render(
      <TurnstileWidget
        ref={ref}
        siteKey="site-key"
        language="fr"
        label="Security check"
        onToken={onToken}
        onError={vi.fn()}
      />
    );

    expect(screen.getByRole("group", { name: "Security check" })).toBeVisible();
    await act(async () => {
      await Promise.resolve();
    });
    expect(fake.options()).toMatchObject({
      sitekey: "site-key",
      action: "contact",
      language: "fr",
    });
    expect(onToken).toHaveBeenLastCalledWith("token-1");

    act(() => {
      fake.options()["expired-callback"]();
    });
    expect(onToken).toHaveBeenLastCalledWith(undefined);

    act(() => {
      ref.current?.reset();
    });
    expect(fake.reset).toHaveBeenCalledWith("widget-1");

    unmount();
    expect(fake.remove).toHaveBeenCalledWith("widget-1");
  });

  it("reports widget errors", async () => {
    const fake = installFakeTurnstile();
    const onToken = vi.fn();
    const onError = vi.fn();
    render(
      <TurnstileWidget
        siteKey="site-key"
        language="en"
        label="Security check"
        onToken={onToken}
        onError={onError}
      />
    );
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      fake.options()["error-callback"]("110200");
    });

    expect(onToken).toHaveBeenCalledWith(undefined);
    expect(onError).toHaveBeenCalledOnce();
  });

  it("reports a script that does not load, unless it was unmounted", async () => {
    const onError = vi.fn();
    const { unmount } = render(
      <TurnstileWidget
        siteKey="site-key"
        language="en"
        label="Security check"
        onToken={vi.fn()}
        onError={onError}
      />
    );
    await act(async () => {
      script()?.dispatchEvent(new Event("error"));
      await Promise.resolve();
    });
    expect(onError).toHaveBeenCalledOnce();
    unmount();
    script()?.remove();

    const late = vi.fn();
    const second = render(
      <TurnstileWidget
        siteKey="site-key"
        language="en"
        label="Security check"
        onToken={vi.fn()}
        onError={late}
      />
    );
    second.unmount();
    await act(async () => {
      script()?.dispatchEvent(new Event("error"));
      await Promise.resolve();
    });
    expect(late).not.toHaveBeenCalled();
  });

  it("does not render after unmounting and resets before rendering", async () => {
    const onToken = vi.fn();
    const ref = createRef<ITurnstileHandle>();
    const { unmount } = render(
      <TurnstileWidget
        ref={ref}
        siteKey="site-key"
        language="en"
        label="Security check"
        onToken={onToken}
        onError={vi.fn()}
      />
    );
    act(() => {
      ref.current?.reset();
    });
    expect(onToken).toHaveBeenCalledWith(undefined);
    unmount();

    const fake = installFakeTurnstile();
    await act(async () => {
      script()?.dispatchEvent(new Event("load"));
      await Promise.resolve();
    });
    expect(fake.render).not.toHaveBeenCalled();
  });
});
