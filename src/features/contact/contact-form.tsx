"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  CircleAlert,
  CircleCheck,
  Clock,
  Mail,
  Send,
  WifiOff,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { CopyEmailButton } from "@/components/layout/copy-email-button";
import { FOCUS_RING, getContactEmail } from "@/components/layout/site-links";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { submitContact } from "@/features/contact/contact-client";
import type { ContactSubmitResult } from "@/features/contact/contact-client";
import {
  TURNSTILE_TEST_SITE_KEY,
  TurnstileWidget,
} from "@/features/contact/turnstile/turnstile-widget";
import type { ITurnstileHandle } from "@/features/contact/turnstile/turnstile-widget";
import { CONTACT_FIELDS, CONTACT_FIELDS_SCHEMA } from "@/features/contact/zod";
import type { ContactField, ContactFields } from "@/features/contact/zod";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** What the alert above the fields says, if anything. */
type Banner =
  | { readonly kind: "summary" }
  | { readonly kind: "rateLimited"; readonly minutes: number }
  | { readonly kind: "verification" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "network" }
  | { readonly kind: "widget" };

/**
 * Site key inlined at build time; the test key when the build has none (local
 * runs and CI). A deployed build always has one (README).
 */
export function turnstileSiteKey(
  value: string | undefined = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
): string {
  return value === undefined || value === "" ? TURNSTILE_TEST_SITE_KEY : value;
}

function bannerFor(
  result: Exclude<ContactSubmitResult, { kind: "sent" }>
): Banner {
  switch (result.kind) {
    case "invalid":
      return { kind: "summary" };
    case "rateLimited":
      return {
        kind: "rateLimited",
        minutes: Math.max(1, Math.ceil(result.retryAfterSeconds / 60)),
      };
    case "verification":
    case "unavailable":
    case "network":
      return { kind: result.kind };
  }
}

export type ContactFormProps = Readonly<{
  /** Called when a link leaves the dialog (the privacy notice). */
  onNavigate: () => void;
}>;

/**
 * The contact form (Stitch "Contact Modal": form, validation error, sent and
 * rate-limited states; MASTERPLAN 4.5 client behavior). Failures keep what was
 * typed, focus moves to the first invalid field, and the Turnstile token is
 * renewed after every answer from the server.
 */
export function ContactForm({
  onNavigate,
}: ContactFormProps): React.JSX.Element {
  const t = useTranslations("UI.contact");
  const locale = useLocale();
  const [sent, setSent] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [token, setToken] = useState<string | undefined>(undefined);
  // One id per message: a retry after a failure reuses it, so Resend
  // delivers the message once (idempotency key, MASTERPLAN 4.5).
  const submissionId = useRef(crypto.randomUUID());
  const [website, setWebsite] = useState("");
  const turnstile = useRef<ITurnstileHandle>(null);
  const sentHeading = useRef<HTMLHeadingElement>(null);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFields>({
    resolver: zodResolver(CONTACT_FIELDS_SCHEMA),
    defaultValues: { name: "", email: "", message: "" },
  });

  useEffect(() => {
    if (sent) {
      sentHeading.current?.focus();
    }
  }, [sent]);

  async function send(values: ContactFields): Promise<void> {
    if (token === undefined) {
      setBanner({ kind: "verification" });
      return;
    }
    setBanner(null);
    const result = await submitContact({
      ...values,
      locale,
      website,
      turnstileToken: token,
      submissionId: submissionId.current,
    });
    if (result.kind === "sent") {
      submissionId.current = crypto.randomUUID();
      reset();
      setSent(true);
      return;
    }
    // Every other answer used or refused the token.
    turnstile.current?.reset();
    setBanner(bannerFor(result));
    if (result.kind === "invalid") {
      for (const field of result.fields) {
        setError(field, { type: "server" });
      }
      const first = CONTACT_FIELDS.find((field) =>
        result.fields.includes(field)
      );
      if (first !== undefined) {
        setFocus(first);
      }
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-muted">
          <CircleCheck
            aria-hidden
            className="size-7 stroke-success"
          />
        </span>
        <h3
          ref={sentHeading}
          tabIndex={-1}
          className="text-xl font-semibold outline-none"
        >
          {t("sent.title")}
        </h3>
        <p className="max-w-xs text-muted-foreground">
          {t("sent.description")}
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setSent(false);
          }}
        >
          {t("sent.another")}
        </Button>
      </div>
    );
  }

  function describedBy(field: ContactField, help?: string): string {
    return [
      errors[field] === undefined ? undefined : `contact-${field}-error`,
      help,
    ]
      .filter((id) => id !== undefined)
      .join(" ");
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(send, () => {
          setBanner({ kind: "summary" });
        })(event);
      }}
      className="flex flex-col gap-5"
    >
      <p className="flex w-fit items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm font-medium">
        <Mail
          aria-hidden
          className="size-4"
        />
        <span className="sr-only">{t("emailLabel")}</span>
        <span className="select-all">{getContactEmail()}</span>
      </p>

      {banner === null ? null : <ContactBanner banner={banner} />}

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="contact-name">{t("name")}</FieldLabel>
          <Input
            id="contact-name"
            autoComplete="name"
            placeholder={t("namePlaceholder")}
            aria-invalid={errors.name === undefined ? undefined : true}
            aria-describedby={describedBy("name") || undefined}
            {...register("name")}
          />
          <FieldError id="contact-name-error">
            {errors.name === undefined ? undefined : t("errors.name")}
          </FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="contact-email">{t("email")}</FieldLabel>
          <Input
            id="contact-email"
            type="email"
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            aria-invalid={errors.email === undefined ? undefined : true}
            aria-describedby={describedBy("email") || undefined}
            {...register("email")}
          />
          <FieldError id="contact-email-error">
            {errors.email === undefined ? undefined : t("errors.email")}
          </FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="contact-message">{t("message")}</FieldLabel>
          <Textarea
            id="contact-message"
            placeholder={t("messagePlaceholder")}
            aria-invalid={errors.message === undefined ? undefined : true}
            aria-describedby={describedBy("message", "contact-message-help")}
            {...register("message")}
          />
          <FieldError id="contact-message-error">
            {errors.message === undefined ? undefined : t("errors.message")}
          </FieldError>
          <FieldDescription id="contact-message-help">
            {t("messageHelp")}
          </FieldDescription>
        </Field>
        {/* Honeypot (MASTERPLAN 4.5): hidden from people and assistive
            technology, out of the tab order; bots fill it. */}
        <div
          aria-hidden
          className="sr-only"
        >
          <label htmlFor="contact-website">{t("website")}</label>
          <input
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => {
              setWebsite(event.target.value);
            }}
          />
        </div>
      </FieldGroup>

      <TurnstileWidget
        ref={turnstile}
        siteKey={turnstileSiteKey()}
        language={locale}
        label={t("verification")}
        onToken={setToken}
        onError={() => {
          setBanner({ kind: "widget" });
        }}
      />

      <p className="text-sm text-muted-foreground">
        {t.rich("privacy", {
          link: (chunks) => (
            <Link
              href="/privacy"
              onClick={onNavigate}
              className={cn(
                "rounded-sm font-medium text-foreground underline underline-offset-4",
                FOCUS_RING
              )}
            >
              {chunks}
            </Link>
          ),
        })}
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="sm:order-2"
        >
          {isSubmitting ? (
            <Spinner label={t("sending")} />
          ) : (
            <Send aria-hidden />
          )}
          {isSubmitting ? t("sending") : t("send")}
        </Button>
        <CopyEmailButton
          variant="secondary"
          size="lg"
        />
      </div>
    </form>
  );
}

const BANNER_ICONS = {
  summary: CircleAlert,
  rateLimited: Clock,
  verification: CircleAlert,
  unavailable: CircleAlert,
  network: WifiOff,
  widget: CircleAlert,
} as const;

function ContactBanner({
  banner,
}: Readonly<{ banner: Banner }>): React.JSX.Element {
  const t = useTranslations("UI.contact.errors");
  const Icon = BANNER_ICONS[banner.kind];
  const text =
    banner.kind === "rateLimited"
      ? t("rateLimited", { minutes: banner.minutes })
      : t(banner.kind);

  return (
    <Alert variant={banner.kind === "rateLimited" ? "warning" : "destructive"}>
      <Icon aria-hidden />
      <AlertDescription className="text-foreground">{text}</AlertDescription>
    </Alert>
  );
}
