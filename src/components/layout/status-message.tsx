import type { ReactNode } from "react";

export type StatusMessageProps = Readonly<{
  title: string;
  description: string;
  children?: ReactNode;
}>;

/** Body of the not-found and error pages: one `<h1>`, text and actions. */
export function StatusMessage({
  title,
  description,
  children,
}: StatusMessageProps): React.JSX.Element {
  return (
    <div className="flex max-w-xl flex-col items-start gap-4 py-12">
      <h1 className="text-4xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="text-base leading-relaxed text-muted-foreground">
        {description}
      </p>
      {children}
    </div>
  );
}
