# Domain and Cloudflare

Puts `https://moliveda.dev` in front of the production Cloud Run service (`MASTERPLAN.md` 10.6). Every step is an owner action in the Cloudflare, Namecheap or Google Cloud consoles (`AGENTS.md`, Mandatory Rule 4). Each step ends with a check you can run from any machine.

Do the steps in order. The domain must be live before the first release, because the production deploy smoke-tests `https://moliveda.dev` after it moves traffic (`scripts/deploy/smoke.ts public`).

Sources: [Cloud Run custom domains](https://cloud.google.com/run/docs/mapping-custom-domains), [Cloudflare CAA records](https://developers.cloudflare.com/ssl/edge-certificates/caa-records/), [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/).

## 1. Cloudflare zone and DNSSEC

1. Add `moliveda.dev` to Cloudflare on the free plan.
2. At Namecheap, change the nameservers to the two Cloudflare gives you. Keep the registrar lock and auto-renew on.
3. In Cloudflare, enable DNSSEC and add the DS record it shows at Namecheap (Advanced DNS, DNSSEC).

Check:

```bash
dig NS moliveda.dev +short          # the two Cloudflare nameservers
dig DS moliveda.dev +short          # the DS record
dig moliveda.dev +dnssec +short     # answers with an RRSIG
```

## 2. Domain mapping

1. Verify the domain for Google Cloud (Search Console) with the account that owns `moliveda-gcloudprojects-prod`.
2. Create the mapping for the apex only:

   ```bash
   gcloud beta run domain-mappings create --service moliveda-web --domain moliveda.dev \
     --project moliveda-gcloudprojects-prod --region us-central1
   gcloud beta run domain-mappings describe --domain moliveda.dev \
     --project moliveda-gcloudprojects-prod --region us-central1
   ```

3. Add every record listed under `resourceRecords` in Cloudflare as **DNS only** (grey cloud).
4. Wait until the certificate is issued (it can take up to a few hours):

   ```bash
   infra/gcp/check.sh production    # "domain mapping certificate ready"
   ```

## 3. Proxy and TLS

1. Switch the mapping records to **Proxied** (orange cloud).
2. SSL/TLS: encryption mode **Full (strict)**, minimum TLS version **1.2**.
3. **Always Use HTTPS: off.** Google documents that with Cloudflare in front, this setting must be off, or Cloudflare intercepts the certificate validation requests and the managed certificate cannot be issued or renewed. HTTP is redirected by the rule in step 4 instead, which leaves `/.well-known/acme-challenge/` alone.

Check:

```bash
curl -sI https://moliveda.dev/en | grep -iE '^(HTTP|cf-ray|server)'   # 200, cf-ray, cloudflare
```

## 4. Redirect Rules

Rules, Redirect Rules, in this order:

| Name            | When                                                                                                         | Then                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `http-to-https` | `(http.request.scheme eq "http" and not starts_with(http.request.uri.path, "/.well-known/acme-challenge/"))` | Dynamic, `concat("https://", http.host, http.request.uri.path)`, 301, keep the query  |
| `www-to-apex`   | `(http.host eq "www.moliveda.dev")`                                                                          | Dynamic, `concat("https://moliveda.dev", http.request.uri.path)`, 301, keep the query |

`www.moliveda.dev` needs a proxied placeholder record so the rule can run: `AAAA www 100::` (the reserved discard prefix), proxied. There is no second domain mapping.

Check:

```bash
curl -sI 'https://www.moliveda.dev/en?x=1' | grep -i '^location'   # https://moliveda.dev/en?x=1
curl -sI http://moliveda.dev/en | grep -i '^location'              # https://moliveda.dev/en
```

## 5. Cache Rules

| Name           | When                                                                                                                                                                                    | Then                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `bypass`       | `(http.request.uri.path eq "/" or starts_with(http.request.uri.path, "/api/") or http.request.uri.path in {"/health" "/ready"} or starts_with(http.request.uri.path, "/.well-known/"))` | Bypass cache                                                                                     |
| `locale-pages` | `(starts_with(http.request.uri.path, "/en") or starts_with(http.request.uri.path, "/es") or starts_with(http.request.uri.path, "/pt") or starts_with(http.request.uri.path, "/fr"))`    | Eligible for cache, Edge TTL "Use cache-control header if present", Browser TTL "Respect origin" |

`/` must never be cached: it redirects by `Accept-Language` and the `NEXT_LOCALE` cookie (`MASTERPLAN.md` 4.1).

Check (the second request should be a `HIT`):

```bash
curl -sI https://moliveda.dev/en | grep -iE '^(cache-control|cf-cache-status)'
curl -sI https://moliveda.dev/en | grep -i '^cf-cache-status'
curl -sI https://moliveda.dev/ready | grep -i '^cf-cache-status'    # BYPASS or DYNAMIC
```

## 6. Security

1. Security, WAF: turn on the free managed ruleset.
2. Rate limiting rule `contact`: `(http.request.method eq "POST" and http.request.uri.path eq "/api/v1/contact")`, per IP, 5 requests per 10 seconds or the closest window the free plan offers, action Block.
3. Transform Rule (Modify Request Header) `origin-verify`, on all incoming requests: **set** `X-Origin-Verify` to the value of `ORIGIN_VERIFY_SECRET` from the `production` GitHub Environment. Type it in the dashboard; never paste it into a file, a ticket or a chat.
4. Speed and Scrape Shield: Rocket Loader **off**, Email Address Obfuscation **off**, Web Analytics automatic injection **off** (the site adds the snippet itself).

Check:

```bash
curl -sI https://moliveda.dev/en | grep -i '^HTTP'                      # 200 (the header reached the origin)
curl -sI "$(gcloud run services describe moliveda-web --format='value(status.url)' \
  --project moliveda-gcloudprojects-prod --region us-central1)/en" | grep -i '^HTTP'   # 403 without the header
```

Rotating the origin secret: `docs/runbooks/secret-rotation.md`.

## 7. Email and DNS hygiene

| Record              | Value                                                                                                       | Proxy    |
| ------------------- | ----------------------------------------------------------------------------------------------------------- | -------- |
| Resend SPF and DKIM | As shown in the Resend domain page                                                                          | DNS only |
| `TXT _dmarc`        | `v=DMARC1; p=none; rua=mailto:<owner reporting address>` first; `p=quarantine` once the reports are clean   | DNS only |
| `CAA @`             | `0 issue "pki.goog"` and `0 issue "letsencrypt.org"` (Cloud Run issues the mapping certificate from either) | —        |
| `MX @`              | `0 .` (null MX), unless `contact@moliveda.dev` must receive replies                                         | —        |

Cloudflare adds the CAA records its own certificate authorities need, because Universal SSL is on; they do not appear in the dashboard.

Check:

```bash
dig TXT _dmarc.moliveda.dev +short
dig CAA moliveda.dev +short     # pki.goog, letsencrypt.org and Cloudflare's
dig MX moliveda.dev +short
```

## 8. Web Analytics

1. Analytics & Logs, Web Analytics: add the site `moliveda.dev`. Copy the token from the snippet (the `token` value only).
2. Set it as the **variable** `NEXT_PUBLIC_CF_BEACON_TOKEN` in the `production` GitHub Environment. It is public, but each build bakes it in, so the next release picks it up.

Check after the release: `curl -s https://moliveda.dev/en | grep -c data-cf-beacon` prints `1`, and visits appear in the dashboard within a few minutes.

## 9. Launch checks

1. Send a production test message (`docs/runbooks/contact-delivery.md`).
2. Run the public smoke test from your machine:

   ```bash
   node scripts/deploy/smoke.ts public https://moliveda.dev
   ```

3. Run `infra/gcp/check.sh production` (monitoring and the domain mapping certificate, `docs/runbooks/monitoring.md`).

## Certificate renewal

The Google-managed certificate renews by itself while the mapping records are proxied, as long as Always Use HTTPS stays off and the `http-to-https` rule keeps excluding `/.well-known/acme-challenge/`. If `check.sh` or the weekly certificate check reports the certificate is not ready, switch the mapping records to **DNS only** until `CertificateProvisioned` is `True` again, then proxy them again. Record what happened after the first renewal in `MASTERPLAN.md` section 13.
