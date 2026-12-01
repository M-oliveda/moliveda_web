import { notFound } from "next/navigation";

// Unknown paths inside a locale render the localized not-found page
// (next-intl docs, "Error files": catching unknown routes).
export default function CatchAllRoute(): never {
  notFound();
}
