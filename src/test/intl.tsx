import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";

import { loadMessages } from "@/i18n/messages";
import type { AppLocale } from "@/i18n/routing";

import type { RenderResult } from "@testing-library/react";
import type { ReactNode } from "react";

/**
 * Renders `ui` with the real messages of `locale`, as the locale layout
 * provides them. Components that read the pathname also need a
 * `next/navigation` mock in their test file.
 */
export async function renderWithIntl(
  ui: ReactNode,
  locale: AppLocale = "en"
): Promise<RenderResult> {
  const messages = await loadMessages(locale);
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={messages}
    >
      {ui}
    </NextIntlClientProvider>
  );
}
