// @vitest-environment node
import { EventEmitter } from "node:events";

import { describe, expect, it, vi } from "vitest";

import {
  CertificateConfigError,
  DEFAULT_MIN_DAYS,
  evaluateCertificate,
  fetchCertificate,
  parseArguments,
} from "./origin-certificate.ts";

import type { ConnectionOptions, TLSSocket } from "node:tls";
import type { Mock } from "vitest";

const NOW = new Date("2027-01-01T00:00:00Z");

function certificate(validTo: string, issuer = "Google Trust Services") {
  return { validTo: new Date(validTo), issuer };
}

/** A fake TLS socket that emits `event` on the next tick. */
function fakeSocket(
  event: "secureConnect" | "timeout" | "error",
  peer: Record<string, unknown> = {}
): {
  readonly open: (options: ConnectionOptions) => TLSSocket;
  readonly options: ConnectionOptions[];
  readonly socket: EventEmitter & {
    readonly end: Mock;
    readonly destroy: Mock;
  };
} {
  const options: ConnectionOptions[] = [];
  const socket = Object.assign(new EventEmitter(), {
    getPeerCertificate: () => peer,
    end: vi.fn(),
    destroy: vi.fn(),
  });
  const open = (value: ConnectionOptions): TLSSocket => {
    options.push(value);
    setImmediate(() => {
      socket.emit(
        event,
        ...(event === "error" ? [new Error("certificate has expired")] : [])
      );
    });
    return socket as unknown as TLSSocket;
  };
  return { open, options, socket };
}

describe("evaluateCertificate", () => {
  it("passes while the certificate has enough days left", () => {
    expect(
      evaluateCertificate(certificate("2027-03-01T00:00:00Z"), NOW, 21)
    ).toStrictEqual({
      ok: true,
      detail:
        "expires 2027-03-01T00:00:00.000Z (59 days), issued by Google Trust Services",
    });
  });

  it("fails when it expires within the threshold", () => {
    expect(
      evaluateCertificate(certificate("2027-01-15T00:00:00Z"), NOW, 21).ok
    ).toBe(false);
  });

  it("fails for an expired certificate", () => {
    expect(
      evaluateCertificate(certificate("2026-12-01T00:00:00Z"), NOW, 1).detail
    ).toContain("(-31 days)");
  });
});

describe("fetchCertificate", () => {
  it("asks the front end for the site by SNI and reads the certificate", async () => {
    const { open, options, socket } = fakeSocket("secureConnect", {
      valid_to: "Mar  1 00:00:00 2027 GMT",
      issuer: { O: "Google Trust Services", CN: "WR3" },
    });

    const result = await fetchCertificate(
      "moliveda.dev",
      "216.239.32.21",
      open
    );

    expect(options).toStrictEqual([
      {
        host: "216.239.32.21",
        port: 443,
        servername: "moliveda.dev",
        timeout: 15_000,
      },
    ]);
    expect(result).toStrictEqual({
      validTo: new Date("2027-03-01T00:00:00Z"),
      issuer: "Google Trust Services",
    });
    expect(socket.end).toHaveBeenCalled();
  });

  it.each([
    [{ CN: "WR3" }, "WR3"],
    [{ O: ["Google Trust Services", "Other"] }, "Google Trust Services"],
    [{}, "unknown issuer"],
  ])("names the issuer from %j", async (issuer, expected) => {
    const { open } = fakeSocket("secureConnect", {
      valid_to: "Mar  1 00:00:00 2027 GMT",
      issuer,
    });

    expect((await fetchCertificate("moliveda.dev", "x", open)).issuer).toBe(
      expected
    );
  });

  it("rejects when the TLS handshake fails", async () => {
    const { open } = fakeSocket("error");

    await expect(fetchCertificate("moliveda.dev", "x", open)).rejects.toThrow(
      "certificate has expired"
    );
  });

  it("rejects and closes the socket on a timeout", async () => {
    const { open, socket } = fakeSocket("timeout");

    await expect(
      fetchCertificate("moliveda.dev", "216.239.32.21", open)
    ).rejects.toThrow("no TLS answer from 216.239.32.21 within 15 s");
    expect(socket.destroy).toHaveBeenCalled();
  });
});

describe("parseArguments", () => {
  it("defaults the threshold", () => {
    expect(parseArguments(["moliveda.dev", "216.239.32.21"])).toStrictEqual({
      host: "moliveda.dev",
      address: "216.239.32.21",
      minDays: DEFAULT_MIN_DAYS,
    });
  });

  it("accepts a threshold", () => {
    expect(parseArguments(["moliveda.dev", "x", "30"]).minDays).toBe(30);
  });

  it.each([
    [[]],
    [["moliveda.dev"]],
    [["moliveda.dev", "x", "0"]],
    [["moliveda.dev", "x", "1.5"]],
  ])("rejects %j", (args) => {
    expect(() => parseArguments(args)).toThrow(CertificateConfigError);
  });
});
