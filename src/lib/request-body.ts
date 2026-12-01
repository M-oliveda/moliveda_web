/** The body is larger than the limit, in bytes (MASTERPLAN 4.5: `413`). */
export class PayloadTooLargeError extends Error {
  constructor(limitBytes: number) {
    super(`Request body larger than ${String(limitBytes)} bytes`);
    this.name = "PayloadTooLargeError";
  }
}

/**
 * Reads the body as UTF-8 text, stopping as soon as it passes `limitBytes`,
 * so an oversized upload is never buffered whole. A `Content-Length` above the
 * limit is refused before reading.
 */
export async function readBodyWithLimit(
  request: Request,
  limitBytes: number
): Promise<string> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limitBytes) {
    throw new PayloadTooLargeError(limitBytes);
  }
  if (request.body === null) {
    return "";
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    total += value.byteLength;
    if (total > limitBytes) {
      await reader.cancel();
      throw new PayloadTooLargeError(limitBytes);
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}
