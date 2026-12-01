import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ResumeDialog } from "@/features/resume/resume-dialog";
import { renderWithIntl } from "@/test/intl";

describe("ResumeDialog", () => {
  it("links to the PDF of the locale before JavaScript runs", async () => {
    await renderWithIntl(<ResumeDialog />, "es");

    const trigger = screen.getByRole("link", { name: "Descargar CV" });
    expect(trigger).toHaveAttribute("href", "/api/v1/resume/es");
    expect(trigger).toHaveAttribute(
      "download",
      "Mauricio_Oliveda_Resume_es.pdf"
    );
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("opens the viewer instead of downloading and returns focus", async () => {
    const user = userEvent.setup();
    await renderWithIntl(<ResumeDialog />);
    const trigger = screen.getByRole("link", { name: "Download CV" });

    await user.click(trigger);

    const dialog = await screen.findByRole("dialog", {
      name: "Mauricio_Oliveda_Resume_en.pdf",
    });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveAccessibleDescription(
      "Preview the resume, copy its link or download the PDF."
    );
    const preview = within(dialog).getByLabelText("Resume preview");
    expect(preview).toHaveAttribute("data", "/api/v1/resume/en");
    expect(preview).toHaveAttribute("type", "application/pdf");
    for (const link of within(dialog).getAllByRole("link", {
      name: "Download PDF",
    })) {
      expect(link).toHaveAttribute(
        "download",
        "Mauricio_Oliveda_Resume_en.pdf"
      );
    }
    expect(
      within(dialog).getAllByRole("link", {
        name: "Open the PDF in a new tab",
      })[0]
    ).toHaveAttribute("target", "_blank");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("copies the absolute link of the PDF", async () => {
    const user = userEvent.setup();
    await renderWithIntl(<ResumeDialog />);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");

    await user.click(screen.getByRole("link", { name: "Download CV" }));
    await user.click(
      (await screen.findAllByRole("button", { name: "Copy link" }))[0]!
    );

    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/api/v1/resume/en`
    );
  });
});
