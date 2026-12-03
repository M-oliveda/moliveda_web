# Domain and Cloudflare

Puts `https://moliveda.dev` in front of the production Cloud Run service (`MASTERPLAN.md` 10.6). Every step is an owner action in the Cloudflare, Namecheap or Google Cloud consoles (`AGENTS.md`, Mandatory Rule 4). Each step ends with a check you can run from any machine.

Sources: [Cloud Run custom domains](https://cloud.google.com/run/docs/mapping-custom-domains), [Cloudflare CAA records](https://developers.cloudflare.com/ssl/edge-certificates/caa-records/), [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/), [Rules language fields](https://developers.cloudflare.com/ruleset-engine/rules-language/fields/reference/), [Cache Rules settings](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/), [Resend Forge](https://resend.com/docs/forge).

## Order

The domain mapping only gets its DNS records once the `moliveda-web` service exists, and the service is created by the first production deploy. So the first release runs in two passes:

1. **Before merging the release:** steps 1, 2.1 and 2.2, and 3 to 8. None of them needs the service.
2. **Merge.** The production run deploys and moves traffic, then fails at "Smoke test the public site", because `moliveda.dev` has no address yet. No tag is created. Nobody can reach the site meanwhile: the `run.app` URL answers `403` without the origin header.
3. **Steps 2.3 to 2.5:** add the mapping's records, wait for the certificate, proxy them.
4. **Re-run the failed jobs** of the production run (`gh run rerun <run-id> --failed`) and approve `production` again. The public smoke test passes and `deploy-prod.yml` creates the release.
5. Step 9.

Later releases need none of this: the domain is already live when they deploy.

## 1. Cloudflare zone and DNSSEC

1. Add `moliveda.dev` to Cloudflare on the free plan.
2. **Before changing the nameservers,** check that Cloudflare's DNS tab holds every record the domain already has. Its import can miss some. For this domain that means the mail records (Namecheap Private Email `MX` and SPF `TXT`), the `google-site-verification` `TXT`, the Resend DKIM record and the `CNAME` of each subdomain that serves another Cloud Run service (`<name>` → `ghs.googlehosted.com`). Keep those `CNAME`s **DNS only** (grey cloud): their Google-managed certificates renew without Cloudflare in the way, and no rule below touches them. List the mapped subdomains with `gcloud beta run domain-mappings list --project moliveda-gcloudprojects-prod --region us-central1`.
3. At Namecheap, change the nameservers to the two Cloudflare gives you. Keep the registrar lock and auto-renew on.
4. In Cloudflare, DNS, Settings: enable DNSSEC. At Namecheap (Domain List, Manage, Advanced DNS, DNSSEC), add the DS record it shows: key tag, algorithm `13`, digest type `2` and digest. A wrong DS record makes validating resolvers reject the whole domain, subdomains included, so compare it with Cloudflare's before saving.

Check:

```bash
dig NS moliveda.dev +short                     # the two Cloudflare nameservers
for s in $(gcloud beta run domain-mappings list --project moliveda-gcloudprojects-prod \
  --region us-central1 --format='value(DOMAIN)'); do dig "$s" +short; done   # every subdomain resolves
dig DS moliveda.dev +short                     # the DS record (minutes to hours after saving it)
dig MX moliveda.dev @1.1.1.1 | grep flags      # includes "ad": the answer validated
```

Right after the DS record appears, some 1.1.1.1 servers can answer `SERVFAIL` for a few subdomains for up to 30 minutes, while answers cached before signing expire. Purging the names at [one.one.one.one/purge-cache](https://one.one.one.one/purge-cache/) clears it sooner.

## 2. Domain mapping

1. Verify the domain for Google Cloud (Search Console) with the account that owns `moliveda-gcloudprojects-prod`.
2. Create the mapping for the apex only. It can be created before the service exists; until then it reports `Route moliveda-web does not exist` and lists no records:

   ```bash
   gcloud beta run domain-mappings create --service moliveda-web --domain moliveda.dev \
     --project moliveda-gcloudprojects-prod --region us-central1
   ```

3. **After the first production deploy** (see "Order"), read the records and add every one listed under `resourceRecords` in Cloudflare as **DNS only** (grey cloud):

   ```bash
   gcloud beta run domain-mappings describe --domain moliveda.dev \
     --project moliveda-gcloudprojects-prod --region us-central1
   ```

4. Wait until the certificate is issued (it can take up to a few hours):

   ```bash
   infra/gcp/check.sh prod    # "domain mapping certificate ready"
   ```

5. Switch the mapping records to **Proxied** (orange cloud).

Check:

```bash
curl -sI https://moliveda.dev/en | grep -iE '^(HTTP|cf-ray|server)'   # 200, cf-ray, cloudflare
```

## 3. TLS

1. SSL/TLS, Overview: encryption mode **Full (strict)**. If the page shows "Automatic SSL/TLS", choose "Custom SSL/TLS" first. Plain "Full" does not check the origin certificate.
2. SSL/TLS, Edge Certificates: minimum TLS version **1.2**.
3. **Always Use HTTPS: off.** Google documents that with Cloudflare in front, this setting must be off, or Cloudflare intercepts the certificate validation requests and the managed certificate cannot be issued or renewed. HTTP is redirected by the rule in step 4 instead, which leaves `/.well-known/acme-challenge/` alone.
4. Leave Cloudflare's HSTS off: the app sends its own `Strict-Transport-Security` header.

Check (through `www`, which is proxied from step 4 on):

```bash
curl -sI --tls-max 1.1 https://www.moliveda.dev/ ; echo "exit $?"   # fails: TLS 1.1 refused
curl -sI --tlsv1.2 https://www.moliveda.dev/ | head -1               # answers
```

## 4. Redirect Rules

Rules, Redirect Rules, in this order. Do not use the dashboard's "Redirect from HTTP to HTTPS" template: it also redirects `/.well-known/acme-challenge/`. Enter each condition with **Edit expression**, not in a field's value box.

| Name            | When                                                                                   | Then                                                                                  |
| --------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `http-to-https` | `(not ssl and not starts_with(http.request.uri.path, "/.well-known/acme-challenge/"))` | Dynamic, `concat("https://", http.host, http.request.uri.path)`, 301, keep the query  |
| `www-to-apex`   | `(http.host eq "www.moliveda.dev")`                                                    | Dynamic, `concat("https://moliveda.dev", http.request.uri.path)`, 301, keep the query |

`ssl` is the Rules language field that is true when the client connection is encrypted; there is no `http.request.scheme` field.

`www.moliveda.dev` needs a proxied placeholder record so the rule can run: `AAAA www 100::` (the reserved discard prefix), proxied. There is no second domain mapping.

Check:

```bash
curl -sI 'https://www.moliveda.dev/en?x=1' | grep -i '^location'   # https://moliveda.dev/en?x=1
curl -sI http://moliveda.dev/en | grep -i '^location'              # https://moliveda.dev/en (after step 2)
```

## 5. Cache Rules

| Name           | When                                                                                                                                                                                    | Then                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `bypass`       | `(http.request.uri.path eq "/" or starts_with(http.request.uri.path, "/api/") or http.request.uri.path in {"/health" "/ready"} or starts_with(http.request.uri.path, "/.well-known/"))` | Bypass cache                                                                                                          |
| `locale-pages` | `(starts_with(http.request.uri.path, "/en") or starts_with(http.request.uri.path, "/es") or starts_with(http.request.uri.path, "/pt") or starts_with(http.request.uri.path, "/fr"))`    | Eligible for cache, Edge TTL "Use cache-control header if present, bypass cache if not", Browser TTL "Respect origin" |

`/` must never be cached: it redirects by `Accept-Language` and the `NEXT_LOCALE` cookie (`MASTERPLAN.md` 4.1). The `locale-pages` Edge TTL caches only what the app marks cacheable.

Check after step 2 (the second request should be a `HIT`):

```bash
curl -sI https://moliveda.dev/en | grep -iE '^(cache-control|cf-cache-status)'
curl -sI https://moliveda.dev/en | grep -i '^cf-cache-status'
curl -sI https://moliveda.dev/ready | grep -i '^cf-cache-status'    # BYPASS or DYNAMIC
```

## 6. Security

1. Security, WAF: the Cloudflare Free Managed Ruleset is deployed by default on the free plan; check it is not turned off.
2. Rate limiting rule `contact`: `(http.request.method eq "POST" and http.request.uri.path eq "/api/v1/contact")`, counted by IP, 5 requests per 10 seconds (the only period the free plan offers), action Block.
3. Request Header Transform Rule `origin-verify` (Rules, Overview, Create rule, **Request Header Transform Rule**): custom filter `(http.host eq "moliveda.dev")`, **Set static** `X-Origin-Verify` to the value of `ORIGIN_VERIFY_SECRET` from the `production` GitHub Environment. The host filter keeps the secret away from any other proxied hostname in the zone. Before step 2 is done, the dashboard warns that the rule "may not apply to your traffic": choose **Ignore and deploy rule anyway**, and do not let it create a proxied record. Type the value in the dashboard; never paste it into a file, a ticket or a chat, and never screenshot the rule with the value showing. If it leaks, rotate it (`docs/runbooks/secret-rotation.md`).
4. Speed: Rocket Loader **off**. Scrape Shield: Email Address Obfuscation **off**.

Check after step 2:

```bash
curl -sI https://moliveda.dev/en | grep -i '^HTTP'                      # 200 (the header reached the origin)
curl -sI "$(gcloud run services describe moliveda-web --format='value(status.url)' \
  --project moliveda-gcloudprojects-prod --region us-central1)/en" | grep -i '^HTTP'   # 403 without the header
```

## 7. Email and DNS hygiene

| Record                 | Value                                                                                                                                                        | Proxy    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Resend sending records | Exactly as the Resend domain page shows them. With Resend Forge this is a `CNAME send` (plus the DKIM `TXT resend._domainkey`); click Verify in Resend after | DNS only |
| Mailbox `MX` and SPF   | Keep the existing provider's records (Namecheap Private Email) so `@moliveda.dev` keeps receiving mail                                                       | —        |
| `TXT _dmarc`           | `v=DMARC1; p=none; rua=mailto:<owner reporting address>` first; `p=quarantine` once the reports are clean                                                    | DNS only |
| `CAA @`                | `0 issue "pki.goog"` and `0 issue "letsencrypt.org"` (Cloud Run issues mapping certificates, the subdomains' included, from either)                          | —        |

Add a null `MX` (`0 .`) only if the domain stops receiving mail altogether. Cloudflare adds the CAA records its own certificate authorities need, because Universal SSL is on; they do not appear in the dashboard.

Check:

```bash
dig TXT _dmarc.moliveda.dev +short
dig CAA moliveda.dev +short     # pki.goog, letsencrypt.org and Cloudflare's
dig MX moliveda.dev +short      # the mailbox provider
dig MX send.moliveda.dev +short # Resend's feedback host
```

## 8. Web Analytics

1. Analytics & Logs, Web Analytics: add the site `moliveda.dev` and decline automatic setup (manual JavaScript snippet; the site adds it itself). Copy the token from the snippet (the `token` value only).
2. Set it as the **variable** `NEXT_PUBLIC_CF_BEACON_TOKEN` in the `production` GitHub Environment. It is public, but each build bakes it in, so set it before the release is built.

Check after the release: `curl -s https://moliveda.dev/en | grep -c data-cf-beacon` prints `1`, and visits appear in the dashboard within a few minutes.

## 9. Launch checks

1. Send a production test message (`docs/runbooks/contact-delivery.md`).
2. Run the public smoke test from your machine:

   ```bash
   node scripts/deploy/smoke.ts public https://moliveda.dev
   ```

3. Run `infra/gcp/check.sh prod` (monitoring and the domain mapping certificate, `docs/runbooks/monitoring.md`).

## Certificate renewal

The Google-managed certificate renews by itself while the mapping records are proxied, as long as Always Use HTTPS stays off and the `http-to-https` rule keeps excluding `/.well-known/acme-challenge/`. If `check.sh` or the weekly certificate check reports the certificate is not ready, switch the mapping records to **DNS only** until `CertificateProvisioned` is `True` again, then proxy them again. Record what happened after the first renewal in `MASTERPLAN.md` section 13.
