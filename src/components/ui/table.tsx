// Copied from origin-ui_web (release 1.3.1). Changes:
// - explicit return types (lint).
// - only the parts the privacy notice uses (Table, TableHeader, TableBody,
//   TableRow, TableHead, TableCell, TableCaption).
// - cells wrap instead of `whitespace-nowrap`; on narrow screens the
//   container still scrolls, so it is a labelled region in the tab order
//   (`regionLabel`, WCAG 2.1.1) with the opaque focus ring (MASTERPLAN 2.4).
// - the container ring uses `ring-border` instead of a translucent foreground.
// - no "use client": it has no client behavior.

import { cn } from "@/lib/utils";

function Table({
  className,
  regionLabel,
  ...props
}: React.ComponentProps<"table"> & {
  /** Accessible name of the scrolling container (usually the caption). */
  regionLabel: string;
}): React.JSX.Element {
  return (
    <div
      data-slot="table-container"
      role="region"
      aria-label={regionLabel}
      tabIndex={0}
      className="relative w-full overflow-x-auto rounded-lg ring-1 ring-border outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({
  className,
  ...props
}: React.ComponentProps<"thead">): React.JSX.Element {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-muted/50 [&_tr]:border-b", className)}
      {...props}
    />
  );
}

function TableBody({
  className,
  ...props
}: React.ComponentProps<"tbody">): React.JSX.Element {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  );
}

function TableRow({
  className,
  ...props
}: React.ComponentProps<"tr">): React.JSX.Element {
  return (
    <tr
      data-slot="table-row"
      className={cn("border-b border-border", className)}
      {...props}
    />
  );
}

function TableHead({
  className,
  ...props
}: React.ComponentProps<"th">): React.JSX.Element {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-3 text-left align-middle text-xs font-semibold tracking-wide text-muted-foreground uppercase",
        className
      )}
      {...props}
    />
  );
}

function TableCell({
  className,
  ...props
}: React.ComponentProps<"td">): React.JSX.Element {
  return (
    <td
      data-slot="table-cell"
      className={cn("px-3 py-2.5 align-top", className)}
      {...props}
    />
  );
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">): React.JSX.Element {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
};
