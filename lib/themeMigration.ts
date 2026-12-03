import { getThemeFromCookie, serializeThemeCookie } from "@pixxl-tools/components";

type Theme = "dark" | "light" | "system";

/** Key the site stored the theme under before pixxl 0.3 (localStorage and a host-only cookie). */
export const LEGACY_THEME_KEY = "theme";

/** The library default (localStorage + cookie), shared by every gtktsc.com site. */
export const THEME_KEY = "pixxl-theme";

export type LegacyThemeEnvironment = {
  /** `document`: read for the old and new cookies, written to expire the old one. */
  cookies: { cookie: string };
  /** `.gtktsc.com` on gtktsc.com hosts; the old cookie is expired there as well. */
  cookieDomain?: string;
  /** True on https pages, as the library decides for its own cookies. */
  secure: boolean;
  /** `localStorage`, or null when the browser refuses it. */
  storage: Pick<Storage, "getItem" | "removeItem"> | null;
};

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

function readItem(storage: LegacyThemeEnvironment["storage"], key: string) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function hasCookie(cookieHeader: string, name: string) {
  return cookieHeader.split(";").some((part) => part.trim().startsWith(`${name}=`));
}

/**
 * Moves a theme saved under the old `theme` key to the library default once:
 * the old value (localStorage first, then the cookie) goes to `setTheme` —
 * the library's `useSitePreferences().setTheme`, which writes `pixxl-theme`
 * to localStorage and the shared cookie — unless a `pixxl-theme` preference
 * already exists (it is newer), then the old value and cookie are deleted so
 * this never runs again. Returns the theme handed to `setTheme`.
 */
export function migrateLegacyTheme(
  environment: LegacyThemeEnvironment,
  setTheme: (theme: Theme) => void,
): Theme | null {
  const { cookieDomain, cookies, secure, storage } = environment;
  const storedLegacy = readItem(storage, LEGACY_THEME_KEY);

  if (storedLegacy === null && !hasCookie(cookies.cookie, LEGACY_THEME_KEY)) {
    return null;
  }

  const legacy = isTheme(storedLegacy)
    ? storedLegacy
    : getThemeFromCookie(cookies.cookie, LEGACY_THEME_KEY);
  const current =
    readItem(storage, THEME_KEY) ?? getThemeFromCookie(cookies.cookie, THEME_KEY);
  const migrated = legacy && !isTheme(current) ? legacy : null;

  if (migrated) {
    setTheme(migrated);
  }

  try {
    storage?.removeItem(LEGACY_THEME_KEY);
  } catch {
    // Storage refused: the expired cookie below still ends the migration here.
  }

  for (const domain of new Set([undefined, cookieDomain])) {
    cookies.cookie = serializeThemeCookie(LEGACY_THEME_KEY, "", {
      domain,
      maxAgeSeconds: 0,
      secure,
    });
  }

  return migrated;
}
