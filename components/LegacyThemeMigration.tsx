"use client";

import { resolveCookieDomain, useSitePreferences } from "@pixxl-tools/components";
import { useEffect } from "react";
import { SITE_COOKIE_DOMAIN } from "../lib/siteConstants";
import { migrateLegacyTheme } from "../lib/themeMigration";

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Renders nothing; on load it moves a theme saved under the site's old
 * `theme` key to the library default (`pixxl-theme`). Must sit inside
 * `SitePreferencesProvider`.
 */
export default function LegacyThemeMigration() {
  const setTheme = useSitePreferences()?.setTheme;

  useEffect(() => {
    if (!setTheme) {
      return;
    }

    migrateLegacyTheme(
      {
        // The domain the library writes `pixxl-theme` to on this host.
        cookieDomain: resolveCookieDomain(SITE_COOKIE_DOMAIN, window.location.hostname),
        cookies: document,
        secure: window.location.protocol.startsWith("https"),
        storage: getStorage(),
      },
      setTheme,
    );
  }, [setTheme]);

  return null;
}
