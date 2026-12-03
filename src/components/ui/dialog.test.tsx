import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function Example({
  closeLabel,
}: {
  closeLabel: string | undefined;
}): React.JSX.Element {
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>Open</DialogTrigger>
      <DialogContent closeLabel={closeLabel}>
        <DialogHeader>
          <DialogTitle>Say hello</DialogTitle>
          <DialogDescription>Send a message</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens as a labelled modal dialog and closes with the close button", async () => {
    const user = userEvent.setup();
    render(<Example closeLabel="Close" />);

    await user.click(screen.getByRole("button", { name: "Open" }));

    const dialog = screen.getByRole("dialog", { name: "Say hello" });
    expect(dialog).toHaveAccessibleDescription("Send a message");
    expect(dialog).toHaveAttribute("data-slot", "dialog-content");

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(
      screen.queryByRole("dialog", { name: "Say hello" })
    ).not.toBeInTheDocument();
  });

  it("closes from a footer action and on Escape", async () => {
    const user = userEvent.setup();
    render(<Example closeLabel={undefined} />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(
      screen.queryByRole("button", { name: "Close" })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
