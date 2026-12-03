import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { createTitleTemplate } from "@pixxl-tools/components/server";
import { getThemeColors } from "@pixxl-tools/components/tokens";
// Documentation site = core + site (header, footer, hero, content pages) +
// docs (DocumentationLayout, AnchorNav, CodeCard, InstallCommand, API cards,
// VersionPicker); document.css paints <html> and gives <body> the body font
// and no margin.
import "@pixxl-tools/components/css/core.css";
import "@pixxl-tools/components/css/site.css";
import "@pixxl-tools/components/css/docs.css";
import "@pixxl-tools/components/css/document.css";
import "./site.css";
import SiteShell from "../components/SiteShell";
import { buildPageMetadata } from "../lib/seoMetadata";
import {
  PACKAGE_NAME,
  SITE_ACCENT,
  SITE_ROUTES,
  SITE_URL,
} from "../lib/siteConstants";
import messages from "../messages/en.json";

// Self-hosted by next/font with a metric-matched fallback; pixxl's sans
// stack reads it through `--pixxl-font-sans-brand` (see site.css).
const inter = Inter({
  display: "swap",
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  ...buildPageMetadata({
    description: messages.metadata.description,
    pathname: SITE_ROUTES.home,
  }),
  applicationName: messages.metadata.applicationName,
  authors: [
    {
      name: messages.metadata.authorName,
      url: messages.metadata.authorUrl,
    },
  ],
  creator: messages.metadata.authorName,
  icons: {
    apple: [
      {
        sizes: "180x180",
        type: "image/png",
        url: "/apple-touch-icon.png",
      },
    ],
    icon: [
      {
        sizes: "any",
        url: "/favicon.ico",
      },
      {
        sizes: "16x16",
        type: "image/png",
        url: "/favicon-16x16.png",
      },
      {
        sizes: "32x32",
        type: "image/png",
        url: "/favicon-32x32.png",
      },
    ],
  },
  manifest: "/manifest.webmanifest",
  metadataBase: new URL(SITE_URL),
  publisher: messages.metadata.authorName,
  // House format: "Page – simple-ascii-chart"; the landing page is
  // "simple-ascii-chart – tagline".
  title: createTitleTemplate(PACKAGE_NAME, {
    tagline: messages.metadata.tagline,
  }),
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  initialScale: 1,
  themeColor: [
    {
      color: getThemeColors("light", SITE_ACCENT).background,
      media: "(prefers-color-scheme: light)",
    },
    {
      color: getThemeColors("dark", SITE_ACCENT).background,
      media: "(prefers-color-scheme: dark)",
    },
  ],
  viewportFit: "cover",
  width: "device-width",
};

/**
 * `suppressHydrationWarning`: the ThemeScript rendered by SiteShell sets the
 * stored theme on <html> before React hydrates.
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      className={inter.variable}
      data-accent={SITE_ACCENT}
      lang="en"
      suppressHydrationWarning
    >
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
