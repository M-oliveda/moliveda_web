import { isoMonthToDate } from "@/i18n/content";
import { PRESENT } from "@/i18n/content-schema";

import type { createFormatter } from "next-intl";

/** A period of the content: ISO months, `"present"` for an open end. */
export interface IPeriod {
  readonly start: string;
  readonly end: string;
  /** The end is a planned date (a program still in progress). */
  readonly expected?: boolean;
}

/** The `UI.dates` texts, already translated. */
export interface IPeriodTexts {
  readonly present: string;
  readonly expected: (date: string) => string;
  readonly range: (start: string, end: string) => string;
}

type DateTimeFormatter = Pick<ReturnType<typeof createFormatter>, "dateTime">;

/**
 * A period such as "Nov 2024 – Apr 2026" in the formatter's locale
 * (MASTERPLAN 4.4: dates are stored as ISO values, never as text). Shared by
 * the pages and the resume PDF.
 */
export function formatPeriod(
  { start, end, expected = false }: IPeriod,
  format: DateTimeFormatter,
  texts: IPeriodTexts
): string {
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
    endText = texts.present;
  } else if (expected) {
    endText = texts.expected(month(end));
  } else {
    endText = month(end);
  }
  return texts.range(month(start), endText);
}
