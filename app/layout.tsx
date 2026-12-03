import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { createTitleTemplate } from "@pixxl-tools/components/server";
import { getThemeColorMeta } from "@pixxl-tools/components/tokens";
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
    // The *.gtktsc.com icon family: accent tile + white mark (public/icon.svg);
    // the .ico (16/32/48) for browsers without SVG favicons.
    icon: [
      {
        sizes: "32x32",
        url: "/favicon.ico",
      },
      {
        type: "image/svg+xml",
        url: "/icon.svg",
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
  // The page background of each scheme; an explicit theme choice updates the
  // meta at runtime (the library's ThemeScript and provider).
  themeColor: getThemeColorMeta(SITE_ACCENT),
  viewportFit: "cover",
  width: "device-width",
};

/**
 * `suppressHydrationWarning`: the ThemeScript rendered by SiteShell sets the
 * stored theme on <html> before React hydrates. The footer year is read here,
 * on the server, and handed to the client shell.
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
        <SiteShell year={new Date().getFullYear()}>{children}</SiteShell>
      </body>
    </html>
  );
}
