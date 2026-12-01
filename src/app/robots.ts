import { connection } from "next/server";

import { buildRobots, getSiteUrl } from "@/i18n/seo";

import type { MetadataRoute } from "next";

// `APP_ENV` is read at request time, so one image never serves another
// environment's rules (MASTERPLAN 4.8).
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return buildRobots(process.env.APP_ENV ?? "local", getSiteUrl());
}
