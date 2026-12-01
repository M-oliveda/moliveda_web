import type { IEmailMessage } from "@/features/contact/email/email-sender";
import type { ContactFields } from "@/features/contact/zod";
import type { AppLocale } from "@/i18n/routing";

/** Escapes every value the visitor typed before it goes into HTML. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export interface IContactEmailOptions {
  readonly from: string;
  readonly to: string;
}

/**
 * The email the owner receives (MASTERPLAN 4.5): sent from the site's
 * address to the owner, with the visitor as `replyTo`. Nothing is ever sent
 * to the visitor's address.
 */
export function buildContactEmail(
  fields: ContactFields & { readonly locale: AppLocale },
  options: IContactEmailOptions
): IEmailMessage {
  const text = [
    `Name: ${fields.name}`,
    `Email: ${fields.email}`,
    `Language: ${fields.locale}`,
    "",
    fields.message,
  ].join("\n");

  const paragraphs = escapeHtml(fields.message).split(/\r?\n/).join("<br>");
  const html = [
    "<p>",
    `<strong>Name:</strong> ${escapeHtml(fields.name)}<br>`,
    `<strong>Email:</strong> ${escapeHtml(fields.email)}<br>`,
    `<strong>Language:</strong> ${fields.locale}`,
    "</p>",
    `<p>${paragraphs}</p>`,
  ].join("");

  return {
    from: `Portfolio <${options.from}>`,
    to: options.to,
    replyTo: fields.email,
    subject: `New message from ${fields.name}`,
    text,
    html,
  };
}
