import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GITHUB_URL, LINKEDIN_URL } from "@/components/layout/site-links";
import {
  buildProfilePage,
  JsonLd,
  serializeJsonLd,
} from "@/components/layout/structured-data";

describe("buildProfilePage", () => {
  it("describes the owner as the page's main entity", async () => {
    const data = await buildProfilePage("es", "https://moliveda.dev");

    expect(data).toMatchObject({
      "@type": "ProfilePage",
      url: "https://moliveda.dev/es",
      inLanguage: "es",
      mainEntity: {
        "@type": "Person",
        name: "Mauricio Oliveda",
        sameAs: [LINKEDIN_URL, GITHUB_URL],
        image: "https://moliveda.dev/profile/profile-image.jpeg",
      },
    });
    const person = data.mainEntity as Record<string, unknown[]>;
    expect(person.knowsLanguage).toHaveLength(4);
    expect(person.alumniOf).toEqual([
      {
        "@type": "EducationalOrganization",
        name: "Universidad Nacional del Litoral",
        url: "https://www.fich.unl.edu.ar/",
      },
      {
        "@type": "EducationalOrganization",
        name: "Jala University & Jalasoft",
      },
    ]);
  });
});

describe("JsonLd", () => {
  it("escapes < so the data cannot close the script", () => {
    expect(serializeJsonLd({ a: "</script>" })).toBe('{"a":"\\u003c/script>"}');
    const { container } = render(<JsonLd data={{ name: "<b>" }} />);
    const script = container.querySelector(
      'script[type="application/ld+json"]'
    );
    expect(JSON.parse(script?.textContent ?? "")).toEqual({ name: "<b>" });
  });
});
