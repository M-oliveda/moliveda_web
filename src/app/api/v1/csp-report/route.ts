import { handleCspReport } from "@/lib/csp-report";
import { getCspReportDeps } from "@/lib/csp-report-deps";

// Receives Content Security Policy violation reports (MASTERPLAN 4.8).
export async function POST(request: Request): Promise<Response> {
  return handleCspReport(request, getCspReportDeps());
}
