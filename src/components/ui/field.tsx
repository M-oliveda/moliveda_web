// Copied from origin-ui_web (release 1.3.1). Changes:
// - explicit return types (lint).
// - only the parts the contact form uses are kept: Field, FieldGroup,
//   FieldLabel, FieldDescription and FieldError (DESIGN.md: port only what
//   the site uses).
// - an invalid field no longer turns its text red: status colors are never
//   used as text (MASTERPLAN 2.4). FieldError shows a red icon next to text in
//   a foreground token, as in the Stitch "Contact Modal" error state.
// - FieldError renders its `children` only; the form passes the translated
//   message (no `errors` array, no `useMemo`), and it has no live-region role:
//   the form announces errors once through its summary alert.
// - no "use client": none of these parts has client behavior.

import { CircleAlert } from "lucide-react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

function FieldGroup({
  className,
  ...props
}: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div
      data-slot="field-group"
      className={cn("flex w-full flex-col gap-5", className)}
      {...props}
    />
  );
}

function Field({
  className,
  ...props
}: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div
      role="group"
      data-slot="field"
      className={cn("group/field flex w-full flex-col gap-2", className)}
      {...props}
    />
  );
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof Label>): React.JSX.Element {
  return (
    <Label
      data-slot="field-label"
      className={cn(
        "w-fit text-xs font-semibold tracking-wider text-muted-foreground uppercase",
        className
      )}
      {...props}
    />
  );
}

function FieldDescription({
  className,
  ...props
}: React.ComponentProps<"p">): React.JSX.Element {
  return (
    <p
      data-slot="field-description"
      className={cn(
        "text-sm leading-normal font-normal text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground",
        className
      )}
      {...props}
    />
  );
}

function FieldError({
  className,
  children,
  ...props
}: React.ComponentProps<"p">): React.JSX.Element | null {
  if (children === undefined || children === null || children === "") {
    return null;
  }
  return (
    <p
      data-slot="field-error"
      className={cn(
        "flex items-center gap-1.5 text-sm font-medium text-foreground",
        className
      )}
      {...props}
    >
      <CircleAlert
        aria-hidden
        className="size-4 shrink-0 stroke-destructive"
      />
      {children}
    </p>
  );
}

export { Field, FieldDescription, FieldError, FieldGroup, FieldLabel };
