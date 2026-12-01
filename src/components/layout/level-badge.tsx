import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { Level } from "@/i18n/content-schema";

export type LevelBadgeProps = Readonly<{
  level: Level;
  className?: string;
}>;

/** A skill or language level as a word, never a number or a bar (D5). */
export function LevelBadge({
  level,
  className,
}: LevelBadgeProps): React.JSX.Element {
  const t = useTranslations("UI.levels");

  return (
    <Badge
      variant="secondary"
      className={className}
    >
      {t(level)}
    </Badge>
  );
}
