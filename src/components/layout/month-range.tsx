import { useFormatter, useTranslations } from "next-intl";

import { isoMonthToDate } from "@/i18n/content";
import { PRESENT } from "@/i18n/content-schema";

export type MonthRangeProps = Readonly<{
  /** ISO month, for example `"2024-11"`. */
  start: string;
  /** ISO month, or `"present"` for a role that has not ended. */
  end: string;
  /** The end is a planned date (a program still in progress). */
  expected?: boolean;
  className?: string;
}>;

/**
 * A period such as "Nov 2024 – Apr 2026", formatted for the current locale
 * (MASTERPLAN 4.4: dates are stored as ISO values, never as text).
 */
export function MonthRange({
  start,
  end,
  expected = false,
  className,
}: MonthRangeProps): React.JSX.Element {
  const t = useTranslations("UI.dates");
  const format = useFormatter();

  function month(iso: string): string {
    // UTC on both sides, so the month never shifts with the server's zone.
    return format.dateTime(isoMonthToDate(iso), {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  let endText: string;
  if (end === PRESENT) {
    endText = t("present");
  } else if (expected) {
    endText = t("expected", { date: month(end) });
  } else {
    endText = month(end);
  }

  return (
    <span className={className}>
      {t("range", { start: month(start), end: endText })}
    </span>
  );
}
