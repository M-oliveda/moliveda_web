// Copied from origin-ui_web (release 1.3.1). Changes:
// - explicit return types (lint).
// - `animate-pulse` on `bg-muted` instead of the upstream shimmer, whose
//   keyframes live in the upstream stylesheet (not copied).

import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton };
