import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import type { IResumeModel } from "@/features/resume/resume-model";
import {
  SPACE_GROTESK_WEIGHTS,
  spaceGroteskFile,
} from "@/lib/fonts/space-grotesk-files";

/**
 * Layout of the resume PDF, matching the owner's original resume: centered
 * name, title and contact line, then sections with a rule under each heading,
 * places and dates aligned right. The texts come from `IResumeModel`. The page
 * carries one bookmark (react-pdf types it on `Page` only).
 */

const FONT_FAMILY = "Space Grotesk";

/**
 * Registers the static Space Grotesk files once per process (react-pdf keeps a
 * global font registry). The page uses only the registered weights.
 */
export function registerResumeFonts(): void {
  Font.register({
    family: FONT_FAMILY,
    fonts: SPACE_GROTESK_WEIGHTS.map((weight) => ({
      src: spaceGroteskFile(weight),
      fontWeight: weight,
    })),
  });
  // Never split words with hyphens: the resume keeps whole words.
  Font.registerHyphenationCallback((word) => [word]);
}

// Brand tokens of DESIGN.md as hex: react-pdf has no CSS variables. Text uses
// brand-950 (body) and brand-600 (secondary); rules use brand-100.
const COLORS = {
  text: "#0b0a09",
  secondary: "#5f513f",
  rule: "#eae1d6",
} as const;

const styles = StyleSheet.create({
  page: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    lineHeight: 1.45,
    color: COLORS.text,
    paddingVertical: 40,
    paddingHorizontal: 48,
  },
  header: { alignItems: "center", marginBottom: 12 },
  name: { fontSize: 22, fontWeight: 700, lineHeight: 1.2 },
  title: {
    fontSize: 10,
    fontWeight: 500,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 4,
  },
  contact: { fontSize: 8.5, color: COLORS.secondary, marginTop: 4 },
  summary: { marginBottom: 6 },
  section: { marginTop: 10 },
  heading: {
    fontSize: 12,
    fontWeight: 500,
    paddingBottom: 3,
    marginBottom: 6,
    borderBottomWidth: 0.75,
    borderBottomColor: COLORS.rule,
  },
  entry: { marginBottom: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  strong: { fontWeight: 700 },
  role: { fontWeight: 500, color: COLORS.secondary },
  aside: { fontSize: 9, color: COLORS.secondary, textAlign: "right" },
  bullet: { flexDirection: "row", marginTop: 2, paddingLeft: 6 },
  bulletMark: { width: 10 },
  bulletText: { flex: 1 },
});

// List mark of the original resume; not text to translate.
const BULLET = "•";

type ResumeDocumentProps = Readonly<{
  model: IResumeModel;
}>;

function Bullet({
  children,
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <View style={styles.bullet}>
      <Text style={styles.bulletMark}>{BULLET}</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

/** The resume as a react-pdf document. */
export function ResumeDocument({
  model,
}: ResumeDocumentProps): React.JSX.Element {
  return (
    <Document
      title={model.documentTitle}
      author={model.name}
      subject={model.title}
      creator={model.name}
      producer={model.name}
      language={model.language}
    >
      <Page
        size="A4"
        style={styles.page}
        bookmark={model.name}
      >
        <View style={styles.header}>
          <Text style={styles.name}>{model.name}</Text>
          <Text style={styles.title}>{model.title}</Text>
          <Text style={styles.contact}>{model.contact.join("  |  ")}</Text>
        </View>
        <Text style={styles.summary}>{model.summary}</Text>

        <View style={styles.section}>
          <Text style={styles.heading}>{model.headings.experience}</Text>
          {model.experience.map((role) => (
            <View
              key={role.key}
              style={styles.entry}
              wrap={false}
            >
              <View style={styles.row}>
                <Text style={styles.strong}>{role.company}</Text>
                <Text style={styles.aside}>{role.location}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.role}>{role.role}</Text>
                <Text style={styles.aside}>{role.period}</Text>
              </View>
              {role.highlights.map((highlight) => (
                <Bullet key={highlight}>{highlight}</Bullet>
              ))}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>{model.headings.education}</Text>
          {model.education.map((program) => (
            <View
              key={program.key}
              style={styles.entry}
              wrap={false}
            >
              <View style={styles.row}>
                <Text style={styles.strong}>{program.institution}</Text>
                <Text style={styles.aside}>{program.location}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.role}>{program.title}</Text>
                <Text style={styles.aside}>{program.period}</Text>
              </View>
            </View>
          ))}
        </View>

        <View
          style={styles.section}
          wrap={false}
        >
          <Text style={styles.heading}>{model.headings.skills}</Text>
          {model.skills.map((line) => (
            <Bullet key={line.key}>
              <Text style={styles.strong}>{line.label}</Text>
              {line.value}
            </Bullet>
          ))}
        </View>
      </Page>
    </Document>
  );
}
