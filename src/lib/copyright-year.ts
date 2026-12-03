/**
 * Year shown in the footer copyright. Cache Components rejects `new Date()`
 * while prerendering, so the value is cached and recomputed when the cache
 * expires (Next.js docs, "Migrating to Cache Components").
 */
export async function getCopyrightYear(): Promise<number> {
  "use cache";
  return Promise.resolve(new Date().getFullYear());
}
