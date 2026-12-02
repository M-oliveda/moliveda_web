# Translation review

Native-speaker review status of the text in `messages/{locale}/` (MASTERPLAN 4.4). English is the source. On 2026-12-02 the owner approved the `es`, `pt` and `fr` text for launch without a native-speaker review. French is written for a beginner-level reader: new or changed French text is still flagged.

| Locale | Files                                                        | Status                               | Reviewer | Date       |
| ------ | ------------------------------------------------------------ | ------------------------------------ | -------- | ---------- |
| `en`   | `ui.json`, `metadata.json`, `privacy.json`, `content/*.json` | Source text                          | Owner    | —          |
| `es`   | `ui.json`, `metadata.json`, `privacy.json`, `content/*.json` | Approved by owner (no native review) | Owner    | 2026-12-02 |
| `pt`   | `ui.json`, `metadata.json`, `privacy.json`, `content/*.json` | Approved by owner (no native review) | Owner    | 2026-12-02 |
| `fr`   | `ui.json`, `metadata.json`, `privacy.json`, `content/*.json` | Approved by owner (no native review) | Owner    | 2026-12-02 |

When a file is added or its text changes, set its locale back to "Pending review" until the owner approves it again.

Phase 4 (2026-11-30) added the shell, page, placeholder and error text to `ui.json` (`profile`, `footer`, `pages`, `placeholder`, `error` and `theme.toggle`). The `es`, `pt` and `fr` versions are still pending review; the French text is flagged. On 2026-12-01 `profile.photoAlt` (the photo's alt text) was added in all four locales and is pending the same review.

Phase 5 (2026-12-01) added the personal content in `content/` (`profile.json`, `experience.json`, `education.json` and `skills.json`, drafted from the owner's resume and MASTERPLAN Appendix B) and the `levels`, `dates`, `profile.primaryTrack` and page keys to `ui.json`. The English text needs the owner's approval, in particular the call-to-action sentence in `content/skills.json` (`contact.description`). The `es`, `pt` and `fr` versions are pending review; the French text is flagged.

Phase 5, modals and privacy (2026-12-01) added `resume` (dialog and PDF labels) and `contact` (form, errors, sent state) to `ui.json`, `footer.privacy`, and the new `privacy.json` (privacy notice). The English privacy notice needs the owner's approval, in particular the "Technical logs" line (request records kept by the hosting) and the Cloudflare row of the storage table. The `es`, `pt` and `fr` versions are pending review; the French text is flagged. On 2026-12-02 `resume.otherLanguages` (the label of the resume's other-language downloads) was added in all four locales and is pending the same review; the French text is flagged.
