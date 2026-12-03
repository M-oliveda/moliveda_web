"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { ComponentProps } from "react";

type CopyState = "idle" | "copied" | "failed";

/** How long the "copied" label stays before the button resets. */
export const COPY_RESET_MS = 2500;

export type CopyButtonProps = Readonly<
  Omit<ComponentProps<typeof Button>, "onClick" | "children"> & {
    /** Returns the text to copy at click time (D17: never in the HTML). */
    getText: () => string;
    label: string;
    copiedLabel: string;
    failedLabel: string;
  }
>;

/**
 * Copies a value to the clipboard. The result is announced through a polite
 * live region, and the label switches to "copied" for a moment; a refused
 * clipboard (permissions, insecure context) says how to copy by hand.
 */
export function CopyButton({
  getText,
  label,
  copiedLabel,
  failedLabel,
  ...props
}: CopyButtonProps): React.JSX.Element {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    return () => {
      clearTimeout(timer.current);
    };
  }, []);

  async function copy(): Promise<void> {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(getText());
      setState("copied");
      timer.current = setTimeout(() => {
        setState("idle");
      }, COPY_RESET_MS);
    } catch {
      setState("failed");
    }
  }

  const Icon = state === "copied" ? Check : Copy;
  let announcement = "";
  if (state === "copied") {
    announcement = copiedLabel;
  } else if (state === "failed") {
    announcement = failedLabel;
  }

  return (
    <>
      <Button
        type="button"
        {...props}
        onClick={() => {
          void copy();
        }}
      >
        <Icon aria-hidden />
        {state === "copied" ? copiedLabel : label}
      </Button>
      {/* Visible only when the copy failed: then the visitor needs the hint. */}
      <span
        role="status"
        className={
          state === "failed" ? "text-xs text-muted-foreground" : "sr-only"
        }
      >
        {announcement}
      </span>
    </>
  );
}
