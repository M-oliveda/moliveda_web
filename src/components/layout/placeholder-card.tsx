import { Hourglass } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type PlaceholderCardProps = Readonly<{
  className?: string;
}>;

/** Stands in for page content until Phase 5 writes it (MASTERPLAN 12). */
export function PlaceholderCard({
  className,
}: PlaceholderCardProps): React.JSX.Element {
  const t = useTranslations("UI.placeholder");

  return (
    <Card className={className}>
      <CardHeader className="grid-cols-[auto_1fr] items-center gap-x-4">
        <span className="row-span-2 flex size-10 items-center justify-center rounded-lg bg-muted">
          <Hourglass
            aria-hidden
            className="size-5 text-primary"
          />
        </span>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
    </Card>
  );
}
