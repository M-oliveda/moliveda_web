# Contact delivery

How a contact message reaches the owner, how to test it in production and what to do when it fails (`MASTERPLAN.md` 4.5). Changes to Resend or DNS are owner actions (`AGENTS.md`, Mandatory Rule 4).

## How it works

`POST /api/v1/contact` validates the form, checks the honeypot and Turnstile, applies the per-instance rate limit and sends one email through Resend's REST API from `CONTACT_FROM_EMAIL` (default `contact@moliveda.dev`) to `CONTACT_TO_EMAIL`, with an idempotency key so a retried request does not send twice. The visitor's address is only the `Reply-To`; the site never sends email to it.

Every outcome is logged with a `contactOutcome` field and never with the address or the message (lengths and ids only):

| `contactOutcome`        | Severity | Meaning                                                               |
| ----------------------- | -------- | --------------------------------------------------------------------- |
| `sent`                  | INFO     | Resend accepted the email (`providerMessageId` is logged)             |
| `invalid`               | INFO     | The form failed validation (field names only)                         |
| `honeypot`              | WARNING  | A bot filled the hidden field; nothing was sent                       |
| `turnstile_failed`      | WARNING  | Turnstile rejected the token (error codes only)                       |
| `turnstile_unavailable` | ERROR    | Turnstile could not be reached                                        |
| `send_failed`           | ERROR    | Resend refused or failed                                              |
| other refusals          | INFO     | Origin, size, content type or rate limit (`403`, `413`, `415`, `429`) |

The log-based metric `contact_submissions` counts them by outcome and the contact failure alert watches `send_failed` and `turnstile_unavailable` (`docs/runbooks/monitoring.md`).

## Before the first production send

1. In Resend, the domain `moliveda.dev` is **Verified**, with its sending records (the Resend Forge `CNAME send` and the DKIM record) in Cloudflare as **DNS only** (`docs/runbooks/domain-and-cloudflare.md`, step 7).
2. The `production` GitHub Environment has `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `TURNSTILE_SECRET_KEY` and the Turnstile site key (`README.md`, environment variables). The Turnstile widget lists `moliveda.dev` as a hostname.

## Production test message

1. Open `https://moliveda.dev/en`, select **Contact Me** and send a short message that says it is a launch test.
2. Check that it arrives at `CONTACT_TO_EMAIL` and that **Reply** goes to the address you typed.
3. Check the log line:

   ```bash
   gcloud logging read 'resource.type="cloud_run_revision" AND jsonPayload.contactOutcome="sent"' \
     --project moliveda-gcloudprojects-prod --limit 1 --freshness 1h
   ```

4. In Resend, Emails: the message shows **Delivered**.

## When messages fail

| Symptom                                  | Look at                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The form shows the generic error         | `contactOutcome="send_failed"` logs: Resend status and code. `providerCode` `edge_1010` means Resend's edge refused the request before its API (a missing or blocked `User-Agent`, `RESEND_USER_AGENT` in `resend-email-sender.ts`). `401`, or `403` with a Resend code, means the API key is wrong or revoked (rotate it in the `production` environment and redeploy) or the `from` domain is not verified. |
| The form says verification failed        | `turnstile_failed` codes. `invalid-input-secret`: wrong secret. `hostname` mismatch: add the hostname to the widget.                                                                                                                                                                                                                                                                                          |
| The form says the service is unavailable | `turnstile_unavailable`: Cloudflare status page; the form recovers by itself.                                                                                                                                                                                                                                                                                                                                 |
| Sent but not received                    | Resend's email log (bounced, suppressed), then the inbox's spam folder. Check DMARC reports.                                                                                                                                                                                                                                                                                                                  |
| Many `429` answers                       | Normal under abuse. If real visitors hit it, check the Cloudflare rate limiting rule first.                                                                                                                                                                                                                                                                                                                   |
