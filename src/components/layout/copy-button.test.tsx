import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { COPY_RESET_MS, CopyButton } from "@/components/layout/copy-button";

function renderButton(): ReturnType<typeof render> {
  return render(
    <CopyButton
      getText={() => "hello@example.com"}
      label="Copy email"
      copiedLabel="Email copied"
      failedLabel="Copy it by hand"
    />
  );
}

describe("CopyButton", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("copies the text, announces it and resets", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderButton();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(writeText).toHaveBeenCalledWith("hello@example.com");
    expect(screen.getByRole("button")).toHaveTextContent("Email copied");
    expect(screen.getByRole("status")).toHaveTextContent("Email copied");

    act(() => {
      vi.advanceTimersByTime(COPY_RESET_MS);
    });
    expect(screen.getByRole("button")).toHaveTextContent("Copy email");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows a hint when the clipboard refuses", async () => {
    const user = userEvent.setup();
    renderButton();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied")
    );

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Copy it by hand");
    expect(status).not.toHaveClass("sr-only");
  });

  it("clears its timer when it unmounts", async () => {
    const user = userEvent.setup();
    const clear = vi.spyOn(globalThis, "clearTimeout");
    const { unmount } = renderButton();
    await user.click(screen.getByRole("button", { name: "Copy email" }));

    unmount();

    expect(clear).toHaveBeenCalled();
  });
});
