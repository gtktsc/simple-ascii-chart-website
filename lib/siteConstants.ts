import type { Coordinates, Settings } from "simple-ascii-chart";

const GTK_TSC_SITE_URL = "https://gtktsc" + ".com";

export const SITE_ROUTES = {
  home: "/",
  usage: "/usage",
  examples: "/examples",
  documentation: "/documentation",
  playground: "/playground",
} as const;

export function documentationVersionRoute(version: string) {
  return `${SITE_ROUTES.documentation}/${version}`;
}

export function documentationSurfaceRoute(version: string, surface: string) {
  return `${documentationVersionRoute(version)}/${surface}`;
}

export function examplesVersionRoute(version: string) {
  return `${SITE_ROUTES.examples}/${version}`;
}

export function playgroundVersionRoute(version: string) {
  return `${SITE_ROUTES.playground}/${version}`;
}

export const EXTERNAL_LINKS = {
  libraryPackage: "https://www.npmjs.com/package/simple-ascii-chart",
  libraryRepository: "https://github.com/gtktsc/ascii-chart",
  cliPackage: "https://www.npmjs.com/package/simple-ascii-chart-cli",
  cliRepository: "https://github.com/gtktsc/simple-ascii-chart-cli",
  projectArticle: `${GTK_TSC_SITE_URL}/en/blog/ascii-chart-design`,
  support: "https://buymeacoffee.com/gtktsc",
  author: GTK_TSC_SITE_URL,
} as const;

export const PACKAGE_NAME = "simple-ascii-chart";
export const CLI_PACKAGE_NAME = "simple-ascii-chart-cli";
export const PIXEL_SITE_LOCALE = "en-US";
// Matches the original site theme store so saved preferences keep working;
// pixxl uses the same key for the `theme` cookie.
export const THEME_STORAGE_KEY = "theme";
// Mirrors the pixxl `md` navbar breakpoint.
export const MOBILE_NAV_QUERY = "(max-width: 720px)";
export const SITE_URL = "https://simple-ascii-chart.gtktsc.com";
export const SITE_TWITTER_HANDLE = "@gtktsc";

export const SITE_SOCIAL_IMAGE = {
  height: 630,
  path: "/og/simple-ascii-chart.png",
  width: 1200,
} as const;

export const CODE_SNIPPET_HEIGHTS = {
  homeDemo: "22rem",
  examplesSource: "20rem",
  examplesOutput: "28rem",
  documentationSource: "22rem",
  documentationPreview: "28rem",
  playgroundOutput: "32rem",
} as const;

export const DEFAULT_PLAYGROUND_INPUT: Coordinates = [
  [1, 2],
  [2, 4],
  [3, 6],
  [4, 8],
];

export const DEFAULT_PLAYGROUND_OPTIONS: Settings = {
  width: 30,
  height: 15,
};
