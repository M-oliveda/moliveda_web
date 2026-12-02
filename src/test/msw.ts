import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

/**
 * HTTP boundary for tests (MASTERPLAN 7): Resend and Turnstile are replaced by
 * msw handlers, and any request without a handler fails the test.
 */
export const server = setupServer();

/** Starts the server for the current test file. */
export function setupMswServer(): void {
  beforeAll(() => {
    server.listen({ onUnhandledFrame: "error" });
  });
  afterEach(() => {
    server.resetHandlers();
  });
  afterAll(() => {
    server.close();
  });
}
