import { cn } from "@/lib/utils";

import type { ReactNode } from "react";

export type PageHeaderProps = Readonly<{
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  className?: string;
}>;

/** Eyebrow, the page's only `<h1>`, and an optional intro (Stitch pages). */
export function PageHeader({
  eyebrow,
  title,
  intro,
  className,
}: PageHeaderProps): React.JSX.Element {
  return (
    <header className={cn("mb-10 flex flex-col gap-2", className)}>
      <p className="flex items-center gap-2 text-xs font-medium tracking-widest text-muted-foreground uppercase">
        <span
          aria-hidden
          className="size-1.5 rounded-full bg-muted-foreground"
        />
        {eyebrow}
      </p>
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        {title}
      </h1>
      {intro === undefined ? null : (
        <div className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          {intro}
        </div>
      )}
    </header>
  );
}
