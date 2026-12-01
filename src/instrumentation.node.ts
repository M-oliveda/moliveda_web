import { EnvValidationError, getEnv } from "@/lib/env";
import type { IEnv } from "@/lib/env";
import { startTracing } from "@/lib/tracing";

// Fail closed (MASTERPLAN 4.7): refuse to start with an invalid configuration.
// Next.js only logs errors thrown from `register`, so exit explicitly. The
// message lists key names only, never values.
let env: IEnv | undefined;
try {
  env = getEnv();
} catch (error) {
  const message =
    error instanceof EnvValidationError
      ? error.message
      : "Environment validation failed";
  console.error(JSON.stringify({ severity: "CRITICAL", message }));
  process.exit(1);
}

// Traces to Cloud Trace on deployed services (MASTERPLAN 4.10). Tracing is
// optional: a failure is logged and the site keeps serving.
try {
  startTracing(env);
} catch (error) {
  console.error(
    JSON.stringify({
      severity: "WARNING",
      message: "Tracing did not start",
      error: error instanceof Error ? error.name : typeof error,
    })
  );
}
