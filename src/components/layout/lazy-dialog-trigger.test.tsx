import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { lazy } from "react";
import { describe, expect, it, vi } from "vitest";

import { ErrorBoundary } from "@/components/layout/error-boundary";
import { LazyDialogTrigger } from "@/components/layout/lazy-dialog-trigger";
import type { ILazyDialogProps } from "@/components/layout/lazy-dialog-trigger";

function FakeDialog({
  open,
  onOpenChange,
}: ILazyDialogProps): React.JSX.Element | null {
  return open ? (
    <div role="dialog">
      <button
        type="button"
        onClick={() => {
          onOpenChange(true);
        }}
      >
        Stay
      </button>
      <button
        type="button"
        onClick={() => {
          onOpenChange(false);
        }}
      >
        Close
      </button>
    </div>
  ) : null;
}

function Boom(): React.JSX.Element {
  throw new Error("chunk failed");
}

describe("LazyDialogTrigger", () => {
  it("warms the code on hover and focus, opens and closes", async () => {
    const preload = vi.fn(() => Promise.resolve());
    const Dialog = lazy(() => Promise.resolve({ default: FakeDialog }));
    const user = userEvent.setup();
    render(
      <LazyDialogTrigger
        name="Test dialog"
        href="/fallback"
        dialog={Dialog}
        preload={preload}
      >
        Open
      </LazyDialogTrigger>
    );
    const trigger = screen.getByRole("link", { name: "Open" });

    await user.hover(trigger);
    expect(preload).toHaveBeenCalled();
    await user.click(trigger);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Stay" }));
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("ignores a failed preload", async () => {
    const preload = vi.fn(() => Promise.reject(new Error("offline")));
    render(
      <LazyDialogTrigger
        name="Test dialog"
        href="/fallback"
        dialog={lazy(() => Promise.resolve({ default: FakeDialog }))}
        preload={preload}
      >
        Open
      </LazyDialogTrigger>
    );

    screen.getByRole("link", { name: "Open" }).focus();

    await expect(preload.mock.results[0]?.value).rejects.toThrow("offline");
  });

  it("becomes a plain link when the dialog cannot load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {
      // React and the boundary report the error; keep the output clean.
    });
    const user = userEvent.setup();
    render(
      <LazyDialogTrigger
        name="Test dialog"
        href="#fallback"
        dialog={lazy(() => Promise.resolve({ default: Boom }))}
        preload={() => Promise.resolve()}
      >
        Open
      </LazyDialogTrigger>
    );
    const trigger = screen.getByRole("link", { name: "Open" });

    await user.click(trigger);

    await vi.waitFor(() => {
      expect(trigger).not.toHaveAttribute("aria-haspopup");
    });
    await user.click(trigger);
    expect(window.location.hash).toBe("#fallback");
  });
});

describe("ErrorBoundary", () => {
  it("shows the fallback and reports the error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {
      // Expected error output.
    });
    render(
      <ErrorBoundary
        name="Preview"
        fallback={<p>Preview unavailable</p>}
      >
        <Boom />
      </ErrorBoundary>
    );

    expect(screen.getByText("Preview unavailable")).toBeInTheDocument();
    expect(error).toHaveBeenCalledWith(
      "Preview failed",
      expect.any(Error),
      expect.any(String)
    );
  });
});
