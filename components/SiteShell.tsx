"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AppMain,
  AppShell,
  SiteHeader,
  SitePreferencesProvider,
  type SiteHeaderLink,
} from "@pixxl-tools/components";
import type { ReactNode } from "react";
import {
  getLibraryVersionFromPathname,
  routeForLibraryVersion,
} from "../lib/documentationVersions.mjs";
import {
  PACKAGE_NAME,
  SITE_ACCENT,
  SITE_COOKIE_DOMAIN,
  SITE_LOCALE,
  SITE_ROUTES,
} from "../lib/siteConstants";
import messages from "../messages/en.json";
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
      // The app icon (public/icon.svg): the library renders it as the
      // decorative 32 px logo.
      logo="/icon.svg"
      renderLink={(props, link) =>
        // A new document for the playground: its CSP differs.
        link.id === "playground" ? <a {...props} /> : <Link {...props} />
      }
      themeSwitcher
    />
  );
}

/**
 * Before pixxl 0.3 the site stored the theme under `theme` (localStorage and
 * a host-only cookie); the theme script moves it to `pixxl-theme` once.
 */
const LEGACY_THEME_MIGRATION = [{ key: "theme" }] as const;

/**
 * Client shell around every page: theme and accent (applied before paint by
 * the provider's ThemeScript; the theme uses the library's default
 * `pixxl-theme` key, shared with the other gtktsc.com sites through the
 * `.gtktsc.com` cookie), next/link for library links, the header (skip link
 * to the library's `#main`), the main landmark and the footer.
 *
 * `footer`: the site footer, rendered on the server by the root layout.
 */
export default function SiteShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer: ReactNode;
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
      migrateFrom={LEGACY_THEME_MIGRATION}
      themeAttribute="data-resolved-theme"
    >
      <AppShell className="site-shell">
        <SiteNavigation />
        <AppMain>{children}</AppMain>
        {footer}
      </AppShell>
    </SitePreferencesProvider>
  );
}
