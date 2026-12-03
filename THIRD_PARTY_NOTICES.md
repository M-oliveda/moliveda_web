# Third-party notices

This repository's source code is licensed under `AGPL-3.0-only` (see [`LICENSE`](./LICENSE)). Third-party code included in it keeps its original license, and its notices are listed here.

## Included code

| Code                                                                                            | Where in this repository                                                                         | License | Copyright                           |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------- | ----------------------------------- |
| [origin-ui](https://github.com/M-oliveda/origin-ui_web) components and tokens (release 1.3.1)   | `src/components/ui/`, `src/lib/utils.ts`, `src/lib/button-variants.ts`, `src/app/globals.css`    | MIT     | Copyright (c) 2026 Mauricio Oliveda |
| [shadcn/ui](https://github.com/shadcn-ui/ui) (`base-nova` style, which origin-ui is built from) | same files as origin-ui; the custom variants from `shadcn/tailwind.css` in `src/app/globals.css` | MIT     | Copyright (c) 2023 shadcn           |

Each copied file says where it comes from and lists the changes made to it in a comment at its top.

Both are distributed under the MIT License:

```text
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Served with the site

| Asset                                                                                        | How it ships                                                                  | License                                      |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------- |
| [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk)                             | Downloaded by `next/font` at build time and served from the site              | SIL Open Font License 1.1 (`OFL-1.1`)        |
| [flag-icons](https://github.com/lipis/flag-icons) (`us`, `es`, `br` and `fr` flags)          | Imported from the npm package at build time and served from the site          | MIT, Copyright (c) 2013 Panayiotis Lipiridis |
| [Simple Icons](https://simpleicons.org) (the technology marks on the About and Skills pages) | Path data imported from the npm package at build time and inlined in the HTML | Package: `CC0-1.0`; see "Trademarks"         |

## Trademarks

The GitHub mark and the LinkedIn logo in `src/components/layout/brand-icons.tsx` are trademarks of GitHub, Inc. and LinkedIn Corporation. They are used only to link to the site owner's profiles, in the single-color form their brand guidelines allow, and are not covered by this repository's license.

The technology marks drawn by `src/components/layout/skill-icon.tsx` come from Simple Icons. Simple Icons is released under CC0-1.0, but each mark remains a trademark of its owner (for example TypeScript, React, Docker or Google Cloud), and some marks carry their own license or brand guidelines ([Simple Icons disclaimer](https://github.com/simple-icons/simple-icons/blob/develop/DISCLAIMER.md)). They are used only to name the technologies the site owner works with, in a single color, and are not covered by this repository's license. Check each mark's license and guidelines again when updating the package.

## npm dependencies

npm dependencies are not copied into the repository, among them Base UI (`@base-ui/react`, MIT), `class-variance-authority` (Apache-2.0), `clsx` (MIT), `tailwind-merge` (MIT) and `lucide-react` (ISC). Their licenses are checked by the dependency review in CI and ship with each package.
