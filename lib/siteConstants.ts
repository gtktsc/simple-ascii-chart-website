import type { Coordinates, Settings } from "simple-ascii-chart";

const GTK_TSC_SITE_URL = "https://gtktsc" + ".com";
/** The footer label of the link to the hub. */
export const GTK_TSC_SITE_HOST = new URL(GTK_TSC_SITE_URL).host;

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
  libraryRepository: "https://github.com/gtktsc/simple-ascii-chart",
  cliPackage: "https://www.npmjs.com/package/simple-ascii-chart-cli",
  cliRepository: "https://github.com/gtktsc/simple-ascii-chart-cli",
  websiteRepository: "https://github.com/gtktsc/simple-ascii-chart-website",
  // Same footer licence target on every gtktsc.com site: the MIT text.
  mitLicense: "https://opensource.org/license/mit",
  projectArticle: `${GTK_TSC_SITE_URL}/en/blog/ascii-chart-design`,
  support: "https://buymeacoffee.com/gtktsc",
  author: GTK_TSC_SITE_URL,
} as const;

export const PACKAGE_NAME = "simple-ascii-chart";
export const CLI_PACKAGE_NAME = "simple-ascii-chart-cli";
export const SITE_LOCALE = "en-US";
/** `data-accent` preset of this site; the other gtktsc.com sites use their own. */
export const SITE_ACCENT = "green";
/**
 * Theme cookie shared by every gtktsc.com site: the library sets it on
 * `.gtktsc.com` for gtktsc.com and its subdomains and keeps it host-only on
 * localhost and preview hosts (`resolveCookieDomain`).
 */
export const SITE_COOKIE_DOMAIN = { shared: ".gtktsc.com" } as const;
export const SITE_URL = "https://simple-ascii-chart.gtktsc.com";
export const SITE_TWITTER_HANDLE = "@gtktsc";

export const SITE_SOCIAL_IMAGE = {
  height: 630,
  path: "/og/simple-ascii-chart.png",
  width: 1200,
} as const;

/** Collapsed heights of long code cards; they expand with "Show more". */
export const CODE_SNIPPET_HEIGHTS = {
  homeDemo: "22rem",
  examplesSource: "20rem",
  examplesOutput: "28rem",
  documentationSource: "22rem",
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
