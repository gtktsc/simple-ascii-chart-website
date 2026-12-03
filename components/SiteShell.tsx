"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AppMain,
  AppShell,
  FooterBar,
  SiteHeader,
  SitePreferencesProvider,
  type FooterBarSource,
  type SiteHeaderLink,
} from "@pixxl-tools/components";
import type { ReactNode } from "react";
import {
  getLibraryVersionFromPathname,
  routeForLibraryVersion,
} from "../lib/documentationVersions.mjs";
import {
  EXTERNAL_LINKS,
  PACKAGE_NAME,
  SITE_ACCENT,
  SITE_COOKIE_DOMAIN,
  SITE_LOCALE,
  SITE_ROUTES,
} from "../lib/siteConstants";
import messages from "../messages/en.json";
import LegacyThemeMigration from "./LegacyThemeMigration";
import LibraryVersionPicker from "./LibraryVersionPicker";
import { usePersistentLibraryVersion } from "./usePersistentLibraryVersion";

const NAV_ITEMS = [
  { exact: true, href: SITE_ROUTES.home, id: "about", label: messages.nav.about },
  { href: SITE_ROUTES.usage, id: "usage", label: messages.nav.usage },
  { href: SITE_ROUTES.examples, id: "examples", label: messages.nav.examples },
  {
    href: SITE_ROUTES.documentation,
    id: "documentation",
    label: messages.nav.documentation,
  },
  {
    href: SITE_ROUTES.playground,
    id: "playground",
    label: messages.nav.playground,
  },
] as const;

/** The library and this website live in separate repositories. */
const FOOTER_SOURCES: FooterBarSource[] = [
  {
    external: true,
    href: EXTERNAL_LINKS.libraryRepository,
    label: messages.footer.librarySource,
  },
  {
    external: true,
    href: EXTERNAL_LINKS.websiteRepository,
    label: messages.footer.websiteSource,
  },
];

/** Version-aware header links: versioned sections open the chosen release. */
export function useSiteNavLinks(pathname: string): SiteHeaderLink[] {
  const { libraryVersion } = usePersistentLibraryVersion();
  const version = getLibraryVersionFromPathname(pathname) ?? libraryVersion;

  return NAV_ITEMS.map((item) => ({
    activePaths: "exact" in item ? undefined : [item.href],
    exact: "exact" in item ? item.exact : undefined,
    href: routeForLibraryVersion(item.href, version),
    id: item.id,
    label: item.label,
  }));
}

function SiteNavigation() {
  const pathname = usePathname();
  const links = useSiteNavLinks(pathname);

  return (
    <SiteHeader
      brand={PACKAGE_NAME}
      brandHref={SITE_ROUTES.home}
      breakpoint="lg"
      controls={<LibraryVersionPicker />}
      currentPath={pathname}
      links={links}
      // The app icon (public/icon.svg) in the library's 32 px logo slot.
      logo={<Image alt="" height={32} priority src="/icon.svg" width={32} />}
      renderLink={(props, link) =>
        // A new document for the playground: its CSP differs.
        link.id === "playground" ? <a {...props} /> : <Link {...props} />
      }
      themeSwitcher
    />
  );
}

function SiteFooter({ year }: { year: number }) {
  return (
    <FooterBar
      author={{ href: EXTERNAL_LINKS.author, name: messages.footer.author }}
      copyright={{ owner: messages.footer.author, year }}
      license={{
        href: EXTERNAL_LINKS.websiteLicense,
        name: messages.footer.license,
      }}
      source={FOOTER_SOURCES}
      support={{ href: EXTERNAL_LINKS.support }}
    />
  );
}

/**
 * Client shell around every page: theme and accent (applied before paint by
 * the provider's ThemeScript; the theme uses the library's default
 * `pixxl-theme` key, shared with the other gtktsc.com sites through the
 * `.gtktsc.com` cookie), next/link for library links, the header (skip link
 * to the library's `#main`), the main landmark and the footer.
 *
 * `year`: the copyright year, read on the server by the root layout so the
 * prerendered footer and the hydrated one agree.
 */
export default function SiteShell({
  children,
  year,
}: {
  children: ReactNode;
  year: number;
}) {
  return (
    <SitePreferencesProvider
      accent={SITE_ACCENT}
      accentStorageKey={false}
      cookieDomain={SITE_COOKIE_DOMAIN}
      densityStorageKey={false}
      linkComponent={Link}
      locale={SITE_LOCALE}
      localeCookieName={false}
      themeAttribute="data-resolved-theme"
    >
      <LegacyThemeMigration />
      <AppShell className="site-shell">
        <SiteNavigation />
        <AppMain>{children}</AppMain>
        <SiteFooter year={year} />
      </AppShell>
    </SitePreferencesProvider>
  );
}
