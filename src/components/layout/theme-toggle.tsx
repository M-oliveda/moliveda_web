"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

/**
 * Switches between the light and dark themes. Both icons are rendered and the
 * `.dark` class picks one, so the server HTML already shows the right icon.
 */
export function ThemeToggle(): React.JSX.Element {
  const t = useTranslations("UI.theme");
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t("toggle")}
      onClick={() => {
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
      }}
    >
      <Sun
        aria-hidden
        className="size-5 dark:hidden"
      />
      <Moon
        aria-hidden
        className="hidden size-5 dark:block"
      />
    </Button>
  );
}
