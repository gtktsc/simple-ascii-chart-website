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
import { useState, type ReactNode } from "react";
import { getCookieDomain } from "../lib/cookieDomain.mjs";
import {
  getLibraryVersionFromPathname,
  routeForLibraryVersion,
} from "../lib/documentationVersions.mjs";
import {
  EXTERNAL_LINKS,
  PACKAGE_NAME,
  SITE_ACCENT,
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

const FOOTER_LINKS = [
  // The author's home page, labelled with its host name ("gtktsc.com").
  { href: EXTERNAL_LINKS.author, label: new URL(EXTERNAL_LINKS.author).host },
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
      brand={
        <>
          <Image
            alt=""
            className="site-brand-logo"
            height={28}
            priority
            src="/android-chrome-192x192.png"
            width={28}
          />
          <span>{PACKAGE_NAME}</span>
        </>
      }
      brandHref={SITE_ROUTES.home}
      breakpoint="lg"
      controls={<LibraryVersionPicker />}
      currentPath={pathname}
      links={links}
      renderLink={(props, link) =>
        // A new document for the playground: its CSP differs (R2-025).
        link.id === "playground" ? <a {...props} /> : <Link {...props} />
      }
      skipToContent="#main"
      themeSwitcher
    />
  );
}

function SiteFooter() {
  return (
    <FooterBar
      author={{ href: EXTERNAL_LINKS.author, name: messages.footer.author }}
      copyright={{ owner: messages.footer.author }}
      license={{
        href: EXTERNAL_LINKS.websiteLicense,
        name: messages.footer.license,
      }}
      links={FOOTER_LINKS}
      linksLabel={messages.footer.linksLabel}
      source={FOOTER_SOURCES}
      support={{ href: EXTERNAL_LINKS.support }}
    />
  );
}

/**
 * Client shell around every page: theme and accent (applied before paint by
 * the provider's ThemeScript; the theme uses the library's default
 * `pixxl-theme` key, shared with the other gtktsc.com sites), next/link for
 * library links, the header, the main landmark and the footer.
 */
export default function SiteShell({ children }: { children: ReactNode }) {
  // Shared with the other gtktsc.com sites; host-only cookies elsewhere.
  const [cookieDomain] = useState(() =>
    typeof window === "undefined"
      ? undefined
      : getCookieDomain(window.location.hostname),
  );

  return (
    <SitePreferencesProvider
      accent={SITE_ACCENT}
      accentStorageKey={false}
      cookieDomain={cookieDomain}
      densityStorageKey={false}
      linkComponent={Link}
      locale={SITE_LOCALE}
      localeCookieName={false}
      themeAttribute="data-resolved-theme"
    >
      <LegacyThemeMigration cookieDomain={cookieDomain} />
      <AppShell className="site-shell">
        <SiteNavigation />
        <AppMain className="site-main" id="main" tabIndex={-1}>
          {children}
        </AppMain>
        <SiteFooter />
      </AppShell>
    </SitePreferencesProvider>
  );
}
