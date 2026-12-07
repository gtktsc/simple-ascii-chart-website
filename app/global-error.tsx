"use client";

import "@pixxl-tools/components/css/core.css";
import "@pixxl-tools/components/css/site.css";
import "@pixxl-tools/components/css/document.css";
import "./site.css";
import { GlobalErrorPage } from "@pixxl-tools/components/server";
import { SITE_ACCENT } from "../lib/siteConstants";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Last-resort boundary for errors in the root layout itself (SiteShell and its
 * header), which `app/error.tsx` cannot catch. The library's GlobalErrorPage
 * renders the whole document: the site accent, the visitor's stored theme
 * (same ThemeScript settings as SitePreferencesProvider in SiteShell) and the
 * library's English texts.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <GlobalErrorPage
      error={error}
      reset={reset}
      // SiteShell's provider stores no accent or density (`…StorageKey={false}`).
      themeScript={{
        accent: SITE_ACCENT,
        accentStorageKey: false,
        attribute: "data-resolved-theme",
        densityStorageKey: false,
      }}
    />
  );
}
