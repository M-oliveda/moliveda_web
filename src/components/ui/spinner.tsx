// Copied from origin-ui_web (release 1.3.1). Changes:
// - explicit return types (lint).
// - the accessible name is a required prop (`label`): JSX literals are not
//   allowed, every string goes through next-intl.

import { Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";

function Spinner({
  className,
  label,
  ...props
}: React.ComponentProps<"svg"> & { label: string }): React.JSX.Element {
  return (
    <Loader2Icon
      role="status"
      aria-label={label}
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
