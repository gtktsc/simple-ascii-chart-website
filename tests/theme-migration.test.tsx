import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import SiteShell from "../components/SiteShell";
import {
  LEGACY_THEME_KEY,
  THEME_KEY,
  migrateLegacyTheme,
  type LegacyThemeEnvironment,
} from "../lib/themeMigration";

/** A localStorage stand-in and a `document.cookie`-like jar that records every write. */
function createEnvironment(
  stored: Record<string, string>,
  cookies: string[] = [],
  cookieDomain?: string,
) {
  const values = new Map(Object.entries(stored));
  const jar = new Map(cookies.map((cookie) => cookie.split("=") as [string, string]));
  const writes: string[] = [];
  const environment: LegacyThemeEnvironment = {
    cookieDomain,
    cookies: {
      get cookie() {
        return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
      },
      set cookie(serialized: string) {
        writes.push(serialized);
        const [name, value] = serialized.split("; ")[0].split("=");

        if (/Max-Age=0(;|$)/.test(serialized)) {
          jar.delete(name);
        } else {
          jar.set(name, value);
        }
      },
    },
    secure: true,
    storage: {
      getItem: (key) => values.get(key) ?? null,
      removeItem: (key) => void values.delete(key),
    },
  };

  return { environment, jar, values, writes };
}

describe("legacy theme key migration", () => {
  test("moves the old localStorage theme to the library key and deletes the old one", () => {
    const { environment, jar, values, writes } = createEnvironment(
      { [LEGACY_THEME_KEY]: "dark" },
      [`${LEGACY_THEME_KEY}=dark`],
      ".gtktsc.com",
    );
    const themes: string[] = [];

    expect(migrateLegacyTheme(environment, (theme) => themes.push(theme))).toBe("dark");
    expect(themes).toEqual(["dark"]);
    expect(values.has(LEGACY_THEME_KEY)).toBe(false);
    expect(jar.has(LEGACY_THEME_KEY)).toBe(false);
    // Host-only and shared-domain copies are both expired.
    expect(writes).toEqual([
      "theme=; Path=/; Max-Age=0; SameSite=Lax; Secure",
      "theme=; Path=/; Max-Age=0; SameSite=Lax; Domain=.gtktsc.com; Secure",
    ]);
  });

  test("falls back to the old cookie when localStorage has nothing", () => {
    const { environment, jar } = createEnvironment({}, [`${LEGACY_THEME_KEY}=light`]);
    const themes: string[] = [];

    expect(migrateLegacyTheme(environment, (theme) => themes.push(theme))).toBe("light");
    expect(themes).toEqual(["light"]);
    expect(jar.has(LEGACY_THEME_KEY)).toBe(false);
  });

  test("keeps an existing pixxl-theme preference and still deletes the old key", () => {
    const { environment, values } = createEnvironment({ [LEGACY_THEME_KEY]: "dark" }, [
      `${THEME_KEY}=light`,
    ]);
    const themes: string[] = [];

    expect(migrateLegacyTheme(environment, (theme) => themes.push(theme))).toBeNull();
    expect(themes).toEqual([]);
    expect(values.has(LEGACY_THEME_KEY)).toBe(false);
  });

  test("drops an invalid old value without writing a theme", () => {
    const { environment, values } = createEnvironment({ [LEGACY_THEME_KEY]: "<script>" });
    const themes: string[] = [];

    expect(migrateLegacyTheme(environment, (theme) => themes.push(theme))).toBeNull();
    expect(themes).toEqual([]);
    expect(values.has(LEGACY_THEME_KEY)).toBe(false);
  });

  test("runs once: nothing to do and no cookie writes after the old key is gone", () => {
    const { environment, writes } = createEnvironment({ [THEME_KEY]: "dark" });

    expect(
      migrateLegacyTheme(environment, () => {
        throw new Error("setTheme must not run");
      }),
    ).toBeNull();
    expect(writes).toEqual([]);
  });

  test("works when localStorage is unavailable or throws", () => {
    const { environment, jar } = createEnvironment({}, [`${LEGACY_THEME_KEY}=dark`]);
    const themes: string[] = [];

    expect(
      migrateLegacyTheme({ ...environment, storage: null }, (theme) => themes.push(theme)),
    ).toBe("dark");
    expect(themes).toEqual(["dark"]);
    expect(jar.has(LEGACY_THEME_KEY)).toBe(false);

    const refusing = createEnvironment({}, [`${LEGACY_THEME_KEY}=light`]);
    const fail = () => {
      throw new Error("SecurityError");
    };

    expect(
      migrateLegacyTheme(
        { ...refusing.environment, storage: { getItem: fail, removeItem: fail } },
        (theme) => themes.push(theme),
      ),
    ).toBe("light");
    expect(refusing.jar.has(LEGACY_THEME_KEY)).toBe(false);
  });

  test("SiteShell moves a saved `theme` to pixxl-theme on load", () => {
    localStorage.setItem(LEGACY_THEME_KEY, "dark");
    document.cookie = `${LEGACY_THEME_KEY}=dark; path=/`;

    render(
      <SiteShell year={2026}>
        <p>Page body</p>
      </SiteShell>,
    );

    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(localStorage.getItem(LEGACY_THEME_KEY)).toBeNull();
    expect(document.cookie).toContain(`${THEME_KEY}=dark`);
    expect(document.cookie).not.toMatch(/(^|; )theme=/);
    expect(screen.getByRole("radio", { name: "Dark" }).getAttribute("aria-checked")).toBe("true");
  });
});
