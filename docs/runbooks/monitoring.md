# Monitoring

Production monitoring (`MASTERPLAN.md` 4.10). The definitions live in `infra/gcp/monitoring/`, `infra/gcp/monitoring.sh` applies them and `infra/gcp/check.sh prod` reports drift. Running the script is an owner action (`AGENTS.md`, Mandatory Rule 4). Alerts go to the owner's email.

## Set up

Needs the `gcloud` beta component (`gcloud components install beta`) and `curl`. The domain must be live first (`docs/runbooks/domain-and-cloudflare.md`), or the uptime checks fail from the start.

```bash
ALERT_EMAIL=<your address> infra/gcp/monitoring.sh --dry-run   # prints what it would create
ALERT_EMAIL=<your address> infra/gcp/monitoring.sh
infra/gcp/check.sh prod                                         # ends with "No drift"
```

`ALERT_EMAIL` is needed only while the notification channel doesn't exist. The script never prints it and never writes it to a file. Google sends a verification email to the address; confirm it, or the alerts are not delivered.

## What exists

| Resource                 | Definition                                                        | What it watches                                                                                                  |
| ------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Uptime checks            | `config.sh` (`UPTIME_PATHS`)                                      | `https://moliveda.dev/en` and `/ready` every 5 minutes from Iowa, Europe and South America, through Cloudflare   |
| Log-based metric         | `log-metric-contact.json`                                         | `contact_submissions`, contact form outcomes by `outcome` (`docs/runbooks/contact-delivery.md`)                  |
| Service and SLOs         | `service.json`, `slo-*.json`                                      | Availability: 99.5% of requests without a `5xx` over 28 days. Latency: 95% of requests under 500 ms over 28 days |
| Alert: site down         | `alert-site-down-v1.json`                                         | An uptime check fails in more than one region                                                                    |
| Alert: availability burn | `alert-availability-burn-v1.json`                                 | The error budget burns 14.4 times too fast over 1 hour, or 6 times over 6 hours                                  |
| Alert: latency burn      | `alert-latency-burn-v1.json`                                      | The latency budget burns 6 times too fast over 6 hours                                                           |
| Alert: contact failures  | `alert-contact-failures-v1.json`                                  | Any `send_failed` or `turnstile_unavailable` in 10 minutes                                                       |
| Dashboard                | `dashboard-v1.json`                                               | Requests by response class, p95 latency, instances, contact outcomes, uptime                                     |
| Origin certificate       | `scripts/deploy/origin-certificate.ts`, weekly in `scheduled.yml` | The Google-managed certificate behind Cloudflare has at least 21 days left (a failure opens an issue)            |
| Domain mapping           | `check.sh prod`                                                   | `Ready` and `CertificateProvisioned` are `True`                                                                  |

The SLOs count every request that reaches Cloud Run, not only `/ready` and the locale pages as `MASTERPLAN.md` 4.10 first said: Cloud Run's request metrics carry no path. Pages served from Cloudflare's cache never reach Cloud Run, so they are not counted either.

## Changing a definition

Edit the file **and bump the version in its display name** (and, for an SLO, in its file name: `slo-latency-v1.json` to `slo-latency-v2.json`, then update the alerts that select it). `check.sh` compares names, so the old version shows as drift, and `monitoring.sh` creates the new one and deletes older versions of the uptime checks, alert policies and dashboard. Older SLOs are not deleted automatically: delete them in the console once no alert uses them. Resources whose names don't start with `moliveda-web` are never touched.

## When an alert fires

| Alert                       | First steps                                                                                                                                                                                                                                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Site down                   | `node scripts/deploy/smoke.ts public https://moliveda.dev`. A `403` everywhere means the Cloudflare Transform Rule and `ORIGIN_VERIFY_SECRET` disagree (`secret-rotation.md`). A `5xx` from Cloudflare (520 to 526) means the origin or its certificate; check the domain mapping (`check.sh prod`). If the latest release broke it, `rollback.md`. |
| Availability burn           | Cloud Run logs with `severity>=ERROR` and Error Reporting for the service. If it started with a release, `rollback.md`.                                                                                                                                                                                                                             |
| Latency burn                | The dashboard: instance count (cold starts?), latency by time. Contact requests wait for Turnstile and Resend; check whether the slow requests are `POST /api/v1/contact`.                                                                                                                                                                          |
| Contact failures            | `contact-delivery.md`, "When messages fail".                                                                                                                                                                                                                                                                                                        |
| Origin certificate (weekly) | `domain-and-cloudflare.md`, "Certificate renewal".                                                                                                                                                                                                                                                                                                  |
