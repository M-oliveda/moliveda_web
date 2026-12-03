import { getContactDeps } from "@/features/contact/contact-deps";
import { handleContact } from "@/features/contact/service";

// REST endpoint of the contact form (MASTERPLAN 4.5). The logic is in the
// service; the origin guard runs in src/proxy.ts for every request (D34).
export async function POST(request: Request): Promise<Response> {
  return handleContact(request, getContactDeps());
}
