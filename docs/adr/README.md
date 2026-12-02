# Architecture decision records

Short records of the decisions that shape this project: the context, what was decided and what follows from it. `MASTERPLAN.md` section 2 keeps the full decision list (D1 to D37, deviations V1 to V8); these records explain the ones a reader is most likely to question. New records copy [the template](0000-template.md) and take the next number. A record is never rewritten after it is accepted; a new record supersedes it.

| #                                              | Decision                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| [0001](0001-keep-content-in-message-files.md)  | Keep all text and personal content in next-intl message files            |
| [0002](0002-cloud-run-behind-cloudflare.md)    | Serve production from Cloud Run behind Cloudflare, with an origin secret |
| [0003](0003-no-csp-nonces.md)                  | Keep pages static: no CSP nonces                                         |
| [0004](0004-one-image-per-environment.md)      | Build one image per environment                                          |
| [0005](0005-artifact-registry-with-cleanup.md) | Store images in Artifact Registry with cleanup policies                  |
| [0006](0006-secrets-in-github-environments.md) | Keep every secret in GitHub Environments                                 |
| [0007](0007-resume-pdf-with-react-pdf.md)      | Render the resume PDFs with react-pdf at build time                      |
| [0008](0008-base-ui-components.md)             | Use the owner's origin-ui components on Base UI                          |
| [0009](0009-deploy-from-rendered-manifest.md)  | Deploy Cloud Run services from a rendered manifest                       |
| [0010](0010-monitoring-as-versioned-files.md)  | Define production monitoring as versioned files applied by the owner     |
