"use client";

// Copied from origin-ui_web (release 1.3.1). Changes:
// - explicit return types (lint).
// - focus ring at full opacity with an offset instead of the translucent
//   upstream ring (MASTERPLAN 2.4); an invalid field keeps the red border.
// - `dark:` color overrides removed; the tokens switch with the theme.
// - only the `default` variant and size are kept (the only ones the site uses).

import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

function Input({
  className,
  type,
  ...props
}: React.ComponentProps<"input">): React.JSX.Element {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 text-base transition-colors outline-none placeholder:text-muted-foreground hover:border-ring focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
        className
      )}
      {...props}
    />
  );
}

export { Input };
