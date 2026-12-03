"use client";

import { useSitePreferences } from "@pixxl-tools/components";
import { useEffect } from "react";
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
export default function LegacyThemeMigration({ cookieDomain }: { cookieDomain?: string }) {
  const setTheme = useSitePreferences()?.setTheme;

  useEffect(() => {
    if (!setTheme) {
      return;
    }

    migrateLegacyTheme(
      {
        cookieDomain,
        cookies: document,
        secure: window.location.protocol.startsWith("https"),
        storage: getStorage(),
      },
      setTheme,
    );
  }, [cookieDomain, setTheme]);

  return null;
}
