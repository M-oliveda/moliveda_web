import type { AppLocale } from "@/i18n/routing";

// Type-only imports of the reference shape. The content files are read at
// run time through `@/i18n/content` only (D26).
import type enEducation from "../../messages/en/content/education.json";
import type enExperience from "../../messages/en/content/experience.json";
import type enProfile from "../../messages/en/content/profile.json";
import type enSkills from "../../messages/en/content/skills.json";
import type enMetadata from "../../messages/en/metadata.json";
import type enPrivacy from "../../messages/en/privacy.json";
import type enUi from "../../messages/en/ui.json";

/**
 * Messages of one locale: one top-level namespace per file in
 * `messages/{locale}/` (MASTERPLAN 4.4). English is the reference shape, so a
 * key missing from it is a compile error wherever it is used.
 */
export interface IMessages {
  readonly UI: typeof enUi;
  readonly Metadata: typeof enMetadata;
  readonly Privacy: typeof enPrivacy;
  readonly Profile: typeof enProfile;
  readonly Experience: typeof enExperience;
  readonly Education: typeof enEducation;
  readonly Skills: typeof enSkills;
}

/** The namespaces Client Components read; everything else stays on the server. */
export type IClientMessages = Pick<IMessages, "UI">;

interface IJsonModule<T> {
  readonly default: T;
}

async function load<T>(path: Promise<unknown>): Promise<T> {
  return ((await path) as IJsonModule<T>).default;
}

/** Imports the files of `locale` and merges them into one messages object. */
export async function loadMessages(locale: AppLocale): Promise<IMessages> {
  const [ui, metadata, privacy, profile, experience, education, skills] =
    await Promise.all([
      load<IMessages["UI"]>(import(`../../messages/${locale}/ui.json`)),
      load<IMessages["Metadata"]>(
        import(`../../messages/${locale}/metadata.json`)
      ),
      load<IMessages["Privacy"]>(
        import(`../../messages/${locale}/privacy.json`)
      ),
      load<IMessages["Profile"]>(
        import(`../../messages/${locale}/content/profile.json`)
      ),
      load<IMessages["Experience"]>(
        import(`../../messages/${locale}/content/experience.json`)
      ),
      load<IMessages["Education"]>(
        import(`../../messages/${locale}/content/education.json`)
      ),
      load<IMessages["Skills"]>(
        import(`../../messages/${locale}/content/skills.json`)
      ),
    ]);
  return {
    UI: ui,
    Metadata: metadata,
    Privacy: privacy,
    Profile: profile,
    Experience: experience,
    Education: education,
    Skills: skills,
  };
}

/**
 * The subset passed to `NextIntlClientProvider`. Without it next-intl sends
 * every namespace to the browser (next-intl docs, "usage/configuration",
 * passing a subset of messages); the content is only rendered on the server.
 */
export function pickClientMessages(messages: IMessages): IClientMessages {
  return { UI: messages.UI };
}
