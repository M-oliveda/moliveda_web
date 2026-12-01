import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import { renderWithIntl } from "@/test/intl";

// next-themes stores the choice and sets the class; the test replaces it and
// checks the requested theme.
const { theme } = vi.hoisted(() => ({
  theme: { resolvedTheme: "light", setTheme: vi.fn() },
}));

vi.mock("next-themes", () => ({ useTheme: () => theme }));

beforeEach(() => {
  theme.setTheme.mockReset();
});

describe("ThemeToggle", () => {
  it.each([
    ["light", "dark"],
    ["dark", "light"],
  ])("switches from %s to %s", async (current, next) => {
    theme.resolvedTheme = current;
    await renderWithIntl(<ThemeToggle />);

    await userEvent.click(
      screen.getByRole("button", {
        name: "Switch between light and dark theme",
      })
    );

    expect(theme.setTheme).toHaveBeenCalledWith(next);
  });

  it("renders both icons so the theme class picks one before hydration", async () => {
    await renderWithIntl(<ThemeToggle />);

    const icons = screen.getByRole("button").querySelectorAll("svg");
    expect(icons).toHaveLength(2);
    expect(icons[0]).toHaveClass("dark:hidden");
    expect(icons[1]).toHaveClass("hidden", "dark:block");
  });
});
