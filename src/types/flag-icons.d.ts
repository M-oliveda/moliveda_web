// Next.js types every `*.svg` import as `any` (next/image-types/global).
// Turbopack (and Vite in tests) resolve the flag-icons files to their URL, so
// this narrower pattern, which wins as the longer match, types them as such.
declare module "flag-icons/flags/4x3/*.svg" {
  const url: string;
  export default url;
}
