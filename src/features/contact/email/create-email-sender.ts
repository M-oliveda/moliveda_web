import "server-only";

import type { IEmailSender } from "@/features/contact/email/email-sender";
import { FakeEmailSender } from "@/features/contact/email/fake-email-sender";
import { ResendEmailSender } from "@/features/contact/email/resend-email-sender";
import type { IEnv } from "@/lib/env";

/** Factory (MASTERPLAN 6): the sender for `EMAIL_DRIVER`. */
export function createEmailSender(
  env: Pick<IEnv, "EMAIL_DRIVER" | "RESEND_API_KEY">,
  fetchImpl?: typeof fetch
): IEmailSender {
  switch (env.EMAIL_DRIVER) {
    case "fake":
      return new FakeEmailSender();
    case "resend":
      if (env.RESEND_API_KEY === undefined) {
        // `parseEnv` requires the key with this driver; never reached.
        throw new Error("RESEND_API_KEY is required with EMAIL_DRIVER=resend");
      }
      return new ResendEmailSender({
        apiKey: env.RESEND_API_KEY,
        ...(fetchImpl === undefined ? {} : { fetch: fetchImpl }),
      });
  }
}
