import { useFormatter, useTranslations } from "next-intl";

import { formatPeriod } from "@/i18n/period";
import type { IPeriod } from "@/i18n/period";

export type MonthRangeProps = Readonly<
  IPeriod & {
    className?: string;
  }
>;

/**
 * A period such as "Nov 2024 – Apr 2026", formatted for the current locale
 * (MASTERPLAN 4.4: dates are stored as ISO values, never as text).
 */
export function MonthRange({
  className,
  ...period
}: MonthRangeProps): React.JSX.Element {
  const t = useTranslations("UI.dates");
  const format = useFormatter();

  return (
    <span className={className}>
      {formatPeriod(period, format, {
        present: t("present"),
        expected: (date) => t("expected", { date }),
        range: (start, end) => t("range", { start, end }),
      })}
    </span>
  );
}
