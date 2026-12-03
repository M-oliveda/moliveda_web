// Copied from origin-ui_web (release 1.3.1). Changes:
// - explicit return types (lint).
// - status colors mark the border and the icon stroke only; the text stays in a
//   foreground token (MASTERPLAN 2.4). A `warning` variant is added for the
//   rate-limit message of the contact form (Stitch "Contact Modal").
// - the `role` is the caller's choice (`alert` for errors, `status` for
//   notices), defaulting to `alert` as upstream.

import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-lg border px-4 py-3 text-left text-sm text-card-foreground has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-3 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "border-border bg-card *:[svg]:stroke-muted-foreground",
        destructive: "border-destructive bg-card *:[svg]:stroke-destructive",
        warning: "border-warning bg-card *:[svg]:stroke-warning",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Alert({
  className,
  variant,
  role = "alert",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof alertVariants>): React.JSX.Element {
  return (
    <div
      data-slot="alert"
      role={role}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

function AlertTitle({
  className,
  ...props
}: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "font-heading font-medium group-has-[>svg]/alert:col-start-2",
        className
      )}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-sm text-pretty text-muted-foreground group-has-[>svg]/alert:col-start-2",
        className
      )}
      {...props}
    />
  );
}

export { Alert, AlertDescription, AlertTitle };
