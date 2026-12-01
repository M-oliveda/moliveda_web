// @vitest-environment node
import { readFile, writeFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { buildOpenApiDocument, OPENAPI_PATH } from "@/features/contact/openapi";

// `npm run openapi` sets this to rewrite the file instead of comparing.
const UPDATE = process.env.UPDATE_OPENAPI === "1";

describe("OpenAPI description", () => {
  it("matches the Zod schemas", async () => {
    const generated = `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`;
    if (UPDATE) {
      await writeFile(OPENAPI_PATH, generated);
    }

    const stored = await readFile(OPENAPI_PATH, "utf8");

    expect(stored, "run `npm run openapi` to update it").toBe(generated);
  });

  it("describes every answer of the route", () => {
    const document = buildOpenApiDocument() as {
      paths: Record<string, { post: { responses: Record<string, unknown> } }>;
    };

    expect(
      Object.keys(document.paths["/api/v1/contact"]!.post.responses)
    ).toEqual(["200", "400", "403", "413", "415", "429", "502", "503"]);
  });
});
