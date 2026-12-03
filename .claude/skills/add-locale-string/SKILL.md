---
name: add-locale-string
description: Add or change a user-facing message key in all four locales (en, es, pt, fr) under messages/, keep the typed shape in sync, and flag the French text for review in messages/REVIEW.md. Use whenever a component needs new UI text or existing text changes.
argument-hint: "<namespace.key.path> <English text>"
arguments: key text
---

Add the message `$key` with the English text `$text` to every locale. Every user-facing string goes through next-intl (`AGENTS.md`, "i18n and content"); a locale is never missing or empty.

1. **Find the file.** UI strings go to `messages/{locale}/ui.json`, page metadata to `metadata.json`, the privacy notice to `privacy.json`. Personal content (`messages/{locale}/content/**`) is the owner's All Rights Reserved text: change it only when the owner asked, and never invent facts or metrics about them. A new file (namespace) must also be added to `IMessages` and `loadMessages` in `src/i18n/messages.ts`.
2. **Read the neighbours first.** Reuse an existing key when one already says the same thing. Follow the surrounding naming. Lists are objects with stable, non-numeric keys. Dates and levels are stored as ISO values and enums and formatted with next-intl's formatter, not written into the text. Use ICU placeholders (`{name}`) for values.
3. **Write all four locales in the same position** of each file:
   - `en`: the source text, `$text`.
   - `es`: neutral Latin American Spanish.
   - `pt`: Brazilian Portuguese (`pt-BR`).
   - `fr`: simple, standard French. The owner reads French at a beginner level, so keep it plain.

   Keep the placeholders and their names identical in every locale.

4. **Record the review.** In `messages/REVIEW.md`, set the changed locales back to "Pending review" and add a dated line naming the key. The French text is always flagged for review.
5. **Check.** Run the related tests through Docker Compose, for example `docker compose run --rm web npx vitest run src/i18n` (the message parity tests), then `docker compose run --rm web npm run typecheck`. A missing key fails the build.

Report the key, the four texts, and the files changed. Say plainly that the `es`, `pt` and `fr` text is a draft pending the owner's approval.
