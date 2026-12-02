import {
  ArrowRight,
  CircleCheck,
  Info,
  Send,
  Server,
  ShieldCheck,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { CopyEmailButton } from "@/components/layout/copy-email-button";
import { PageHeader } from "@/components/layout/page-header";
import { FOCUS_RING, SOURCE_CODE_URL } from "@/components/layout/site-links";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ContactDialog } from "@/features/contact/contact-dialog";
import { isoMonthToDate } from "@/i18n/content";
import { cn } from "@/lib/utils";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Month of the current text; update it whenever the notice changes. */
export const PRIVACY_UPDATED = "2026-12";

const SECTIONS = [
  "data",
  "providers",
  "rights",
  "storage",
  "licensing",
] as const;

type SectionId = (typeof SECTIONS)[number];

const COLLECTED = ["form", "security", "statistics", "logs"] as const;

const RIGHTS = [
  "access",
  "correction",
  "deletion",
  "withdrawal",
  "sharing",
] as const;

const PROVIDERS: readonly {
  readonly key: "resend" | "cloudflare" | "google";
  readonly icon: LucideIcon;
}[] = [
  { key: "resend", icon: Send },
  { key: "cloudflare", icon: ShieldCheck },
  { key: "google", icon: Server },
];

const STORAGE = [
  { key: "locale", name: "NEXT_LOCALE" },
  { key: "theme", name: "theme" },
  { key: "turnstile", name: undefined },
] as const;

function Section({
  id,
  title,
  children,
}: Readonly<{
  id: SectionId;
  title: string;
  children: ReactNode;
}>): React.JSX.Element {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex scroll-mt-24 flex-col gap-4"
    >
      <h2
        id={`${id}-title`}
        className="text-2xl font-semibold tracking-tight"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Privacy notice (Stitch "Privacy Notice", MASTERPLAN 4.2): what is collected
 * and why, the providers, the visitor's rights under the LGPD and the GDPR,
 * the cookies and storage, and the licensing. The email is only revealed by
 * the copy action (D17).
 */
export function PrivacyPage(): React.JSX.Element {
  const t = useTranslations("Privacy");
  const format = useFormatter();
  const updated = format.dateTime(isoMonthToDate(PRIVACY_UPDATED), {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const copyEmail = <CopyEmailButton variant="outline" />;

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        intro={
          <>
            <p>{t("intro")}</p>
            <p className="mt-1 text-sm">{t("updated", { date: updated })}</p>
          </>
        }
      />

      <nav
        aria-label={t("toc.label")}
        className="mb-12 rounded-lg border border-border p-4"
      >
        <p className="mb-2 text-sm font-semibold">{t("toc.label")}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {SECTIONS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={cn(
                  "rounded-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline",
                  FOCUS_RING
                )}
              >
                {t(`toc.${id}`)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-12">
        <Section
          id="data"
          title={t("toc.data")}
        >
          <Card>
            <CardContent className="flex flex-col gap-2">
              <h3 className="text-lg font-semibold">
                {t("data.controllerTitle")}
              </h3>
              <p className="text-muted-foreground">{t("data.controller")}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col gap-2">
              <h3 className="text-lg font-semibold">
                {t("data.collectedTitle")}
              </h3>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground">
                {COLLECTED.map((key) => (
                  <li key={key}>{t(`data.collected.${key}`)}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col gap-2">
              <h3 className="text-lg font-semibold">
                {t("data.purposeTitle")}
              </h3>
              <p className="text-muted-foreground">{t("data.purpose")}</p>
            </CardContent>
          </Card>
        </Section>

        <Section
          id="providers"
          title={t("toc.providers")}
        >
          <ul className="grid gap-4 sm:grid-cols-2">
            {PROVIDERS.map(({ key, icon: Icon }) => (
              <li key={key}>
                <Card className="h-full">
                  <CardContent className="flex flex-col gap-1">
                    <h3 className="flex items-center gap-2 text-lg font-semibold">
                      <Icon
                        aria-hidden
                        className="size-5"
                      />
                      {t(`providers.${key}`)}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {t(`providers.${key}Role`)}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
            <li>
              <Card className="h-full">
                <CardContent className="flex h-full items-center gap-3">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full bg-success"
                  />
                  <p className="font-medium">{t("providers.noSale")}</p>
                </CardContent>
              </Card>
            </li>
          </ul>
        </Section>

        <Section
          id="rights"
          title={t("rights.title")}
        >
          <Card>
            <CardContent className="flex flex-col gap-4">
              <ul className="grid gap-2 sm:grid-cols-2">
                {RIGHTS.map((key) => (
                  <li
                    key={key}
                    className="flex items-center gap-2"
                  >
                    <CircleCheck
                      aria-hidden
                      className="size-4 shrink-0 stroke-success"
                    />
                    {t(`rights.${key}`)}
                  </li>
                ))}
              </ul>
              <p className="border-t border-border pt-4 text-sm text-muted-foreground">
                {t("rights.law")}
              </p>
              <div className="flex flex-col items-start gap-3 rounded-lg bg-muted p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium">{t("rights.request")}</p>
                {copyEmail}
              </div>
            </CardContent>
          </Card>
        </Section>

        <Section
          id="storage"
          title={t("toc.storage")}
        >
          <Table regionLabel={t("storage.caption")}>
            <TableCaption className="sr-only">
              {t("storage.caption")}
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{t("storage.name")}</TableHead>
                <TableHead scope="col">{t("storage.type")}</TableHead>
                <TableHead scope="col">{t("storage.purpose")}</TableHead>
                <TableHead scope="col">{t("storage.duration")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {STORAGE.map(({ key, name }) => (
                <TableRow key={key}>
                  <TableHead
                    scope="row"
                    className="h-auto py-2.5 text-sm tracking-normal text-foreground normal-case"
                  >
                    {name ?? t("storage.turnstileName")}
                  </TableHead>
                  <TableCell>{t(`storage.${key}Type`)}</TableCell>
                  <TableCell>{t(`storage.${key}Purpose`)}</TableCell>
                  <TableCell>{t(`storage.${key}Duration`)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Info
              aria-hidden
              className="size-4 shrink-0"
            />
            {t("storage.none")}
          </p>
        </Section>

        <Section
          id="licensing"
          title={t("toc.licensing")}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardContent className="flex flex-col gap-2">
                <h3 className="text-lg font-semibold">
                  {t("licensing.codeTitle")}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {t("licensing.code")}
                </p>
                <a
                  href={SOURCE_CODE_URL}
                  target="_blank"
                  className={cn(
                    "inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium underline underline-offset-4",
                    FOCUS_RING
                  )}
                >
                  {t("licensing.source")}
                  <ArrowRight
                    aria-hidden
                    className="size-4"
                  />
                </a>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col gap-2">
                <h3 className="text-lg font-semibold">
                  {t("licensing.contentTitle")}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {t("licensing.content")}
                </p>
              </CardContent>
            </Card>
          </div>
          <p className="text-sm text-muted-foreground">
            {t("licensing.credits")}
          </p>
        </Section>

        <Card className="bg-muted/50 shadow-none">
          <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">{t("questions.title")}</h2>
              <p className="text-sm text-muted-foreground">
                {t("questions.description")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {copyEmail}
              <ContactDialog />
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
