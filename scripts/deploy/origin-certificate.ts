/**
 * Expiry check of the Google-managed certificate behind Cloudflare (MASTERPLAN 10.6, 13).
 * Visitors see Cloudflare's edge certificate, so an uptime check never notices when the
 * origin certificate of the domain mapping fails to renew. This connects to Google's front
 * end directly, asks for the site by SNI, validates the certificate and fails when it
 * expires within the threshold. TLS only: no HTTP request is sent, so the origin guard is
 * not involved and no secret is needed.
 *
 *   node scripts/deploy/origin-certificate.ts <site host> <front end address> [min days]
 *
 * The address is one of the A records Cloud Run lists for the mapping
 * (`gcloud beta run domain-mappings describe`).
 */
import { connect } from "node:tls";

import type { ConnectionOptions, TLSSocket } from "node:tls";

export const DEFAULT_MIN_DAYS = 21;
const DAY_MS = 86_400_000;
const TIMEOUT_MS = 15_000;

export interface IOriginCertificate {
  readonly validTo: Date;
  readonly issuer: string;
}

export interface ICertificateVerdict {
  readonly ok: boolean;
  readonly detail: string;
}

/** Thrown for bad arguments. */
export class CertificateConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CertificateConfigError";
  }
}

export function evaluateCertificate(
  certificate: IOriginCertificate,
  now: Date,
  minDays: number
): ICertificateVerdict {
  const days = Math.floor(
    (certificate.validTo.getTime() - now.getTime()) / DAY_MS
  );
  const detail = `expires ${certificate.validTo.toISOString()} (${String(days)} days), issued by ${certificate.issuer}`;
  return { ok: days >= minDays, detail };
}

// Certificate name fields can repeat; the first value names the issuer.
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Opens a TLS connection to `address` with `host` as the SNI name. Node validates the chain
 * and that the certificate covers `host`; a failure rejects.
 */
export function fetchCertificate(
  host: string,
  address: string,
  open: (options: ConnectionOptions) => TLSSocket = connect
): Promise<IOriginCertificate> {
  return new Promise((resolve, reject) => {
    const socket = open({
      host: address,
      port: 443,
      servername: host,
      timeout: TIMEOUT_MS,
    });
    socket.once("secureConnect", () => {
      const peer = socket.getPeerCertificate();
      socket.end();
      resolve({
        validTo: new Date(peer.valid_to),
        issuer:
          firstValue(peer.issuer.O) ??
          firstValue(peer.issuer.CN) ??
          "unknown issuer",
      });
    });
    socket.once("timeout", () => {
      socket.destroy();
      reject(new Error(`no TLS answer from ${address} within 15 s`));
    });
    socket.once("error", reject);
  });
}

export function parseArguments(args: readonly string[]): {
  readonly host: string;
  readonly address: string;
  readonly minDays: number;
} {
  const [host, address, days] = args;
  if (!host || !address) {
    throw new CertificateConfigError(
      "usage: node scripts/deploy/origin-certificate.ts <site host> <front end address> [min days]"
    );
  }
  const minDays = days === undefined ? DEFAULT_MIN_DAYS : Number(days);
  if (!Number.isInteger(minDays) || minDays < 1) {
    throw new CertificateConfigError("min days must be a positive integer");
  }
  return { host, address, minDays };
}

async function main(): Promise<void> {
  const { host, address, minDays } = parseArguments(process.argv.slice(2));
  try {
    const verdict = evaluateCertificate(
      await fetchCertificate(host, address),
      new Date(),
      minDays
    );
    (verdict.ok ? console.warn : console.error)(
      `${verdict.ok ? "ok  " : "FAIL"} origin certificate of ${host}: ${verdict.detail}`
    );
    if (!verdict.ok) {
      console.error(
        `Renew it: docs/runbooks/domain-and-cloudflare.md, "Certificate renewal" (at least ${String(minDays)} days expected).`
      );
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(
      `FAIL origin certificate of ${host}: ${error instanceof Error ? error.message : "TLS failed"}`
    );
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}
