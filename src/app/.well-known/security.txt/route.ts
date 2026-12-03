import { connection } from "next/server";

import { getSiteUrl } from "@/i18n/seo";
import { createSecurityTxtResponse } from "@/lib/security-txt";

// `connection()`: `Expires` is computed per request, never at build time.
export async function GET(): Promise<Response> {
  await connection();
  return createSecurityTxtResponse(new Date(), getSiteUrl());
}
