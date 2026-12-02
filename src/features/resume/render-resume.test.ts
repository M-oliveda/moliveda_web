// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  renderResumePdf,
  resumeHeaders,
} from "@/features/resume/render-resume";
import { resumeFileName, resumePath } from "@/features/resume/resume-files";

// MASTERPLAN 4.6: each PDF stays under a size budget.
const SIZE_BUDGET_BYTES = 150 * 1024;

function latin1(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("latin1");
}

describe("renderResumePdf", () => {
  it("renders a complete PDF within the size budget", async () => {
    const pdf = await renderResumePdf("pt");
    const text = latin1(pdf);

    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(text).toContain("/Lang (pt-BR)");
    expect(pdf.byteLength).toBeLessThan(SIZE_BUDGET_BYTES);
  });
});

describe("resume files", () => {
  it("names the file and the path per locale", () => {
    expect(resumePath("es")).toBe("/api/v1/resume/es");
    expect(resumeFileName("es")).toBe("Mauricio_Oliveda_Resume_es.pdf");
  });

  it("serves the PDF inline with its file name", () => {
    const headers = resumeHeaders("fr", 1234);

    expect(headers.get("Content-Type")).toBe("application/pdf");
    expect(headers.get("Content-Length")).toBe("1234");
    expect(headers.get("Content-Disposition")).toBe(
      'inline; filename="Mauricio_Oliveda_Resume_fr.pdf"'
    );
  });
});
