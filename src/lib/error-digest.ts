/**
 * The `digest` Next.js attaches to errors from Server Components, which
 * matches the server log. A thrown value may not be an `Error` (Next.js docs,
 * `error.js`), so it is narrowed first.
 */
export function readErrorDigest(error: unknown): string | undefined {
  if (error instanceof Error && "digest" in error) {
    const { digest } = error;
    return typeof digest === "string" && digest !== "" ? digest : undefined;
  }
  return undefined;
}
