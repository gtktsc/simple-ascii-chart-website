import React from "react";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import {
  SitePreferencesProvider,
  apiExampleAnchor,
  apiGroupAnchor,
} from "@pixxl-tools/components";
import { en } from "@pixxl-tools/components/locales/en";
import { getThemeColorMeta, getThemeColors } from "@pixxl-tools/components/tokens";
import Home from "../app/page";
import RootLayout, { viewport } from "../app/layout";
import NotFound, { metadata as notFoundMetadata } from "../app/not-found";
import ErrorBoundary from "../app/error";
import Usage from "../app/usage/page";
import Examples from "../app/examples/page";
import VersionedExamples, {
  generateMetadata as generateExamplesMetadata,
  generateStaticParams as generateExamplesStaticParams,
} from "../app/examples/[version]/page";
import ExampleSection from "../app/examples/ExampleSection";
import {
  EXAMPLE_DEFINITIONS,
  getExampleSource,
  renderExample,
} from "../app/examples/exampleData";
import Documentation from "../app/documentation/page";
import DocumentationVersion, {
  generateMetadata as generateDocumentationVersionMetadata,
  generateStaticParams as generateDocumentationVersionStaticParams,
} from "../app/documentation/[version]/page";
import DocumentationSurface, {
  generateMetadata as generateDocumentationSurfaceMetadata,
  generateStaticParams as generateDocumentationSurfaceStaticParams,
} from "../app/documentation/[version]/[surface]/page";
import Playground from "../app/playground/page";
import VersionedPlayground, {
  generateMetadata as generatePlaygroundMetadata,
  generateStaticParams as generatePlaygroundStaticParams,
} from "../app/playground/[version]/page";
import PlaygroundClient from "../app/playground/PlaygroundClient";
import { usePlaygroundState } from "../app/playground/usePlaygroundState";
import sitemap from "../app/sitemap";
import robots from "../app/robots";
import manifest from "../app/manifest";
import { GET, POST } from "../app/api/route";
import AboutDemoImage from "../components/AboutDemoImage";
import DynamicEditablePlot from "../components/DynamicEditablePlot";
import EditablePlot from "../components/EditablePlot";
import JsonLd from "../components/JsonLd";
import SiteShell from "../components/SiteShell";
import {
  applyLibraryVersion,
  getLibraryVersionSnapshot,
  getServerLibraryVersionSnapshot,
  isLibraryVersion,
  LIBRARY_VERSION_STORAGE_KEY,
  readPreferredLibraryVersion,
  subscribeToLibraryVersion,
} from "../components/libraryVersionStore";
import { editorTheme } from "../components/editablePlotConstants";
import { useEditablePlot } from "../components/useEditablePlot";
import { configureMonaco, createMonacoWorker } from "../components/monacoSetup";
import { loader } from "@monaco-editor/react";
import { buildPageMetadata, toCanonicalAbsoluteUrl } from "../lib/seoMetadata";
import {
  DEFAULT_PLAYGROUND_INPUT,
  DEFAULT_PLAYGROUND_OPTIONS,
  EXTERNAL_LINKS,
  PACKAGE_NAME,
  SITE_ACCENT,
  SITE_ROUTES,
  SITE_URL,
} from "../lib/siteConstants";
import { THEME_KEY } from "../lib/themeMigration";
import messages from "../messages/en.json";
import { API_DOCS_BY_VERSION } from "../app/generated/api-docs";

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <SitePreferencesProvider accent={SITE_ACCENT}>
      {ui}
    </SitePreferencesProvider>,
  );
}

function linkHref(name: string | RegExp) {
  return screen.getByRole("link", { name }).getAttribute("href");
}

describe("pages and routes", () => {
  test("provides at least 50 additional renderer examples", () => {
    expect(EXAMPLE_DEFINITIONS.length).toBeGreaterThanOrEqual(104);
    expect(new Set(EXAMPLE_DEFINITIONS.map(({ id }) => id)).size).toBe(
      EXAMPLE_DEFINITIONS.length,
    );

    const counts = Object.groupBy(
      EXAMPLE_DEFINITIONS,
      ({ method }) => method,
    );

    expect(Object.keys(counts).sort()).toEqual([
      "candlestick",
      "heatmap",
      "histogram",
      "plot",
      "renderChart",
      "sparkline",
    ]);

    Object.values(counts).forEach((examples) => {
      expect(examples?.length).toBeGreaterThanOrEqual(6);
    });

    EXAMPLE_DEFINITIONS.forEach((example) => {
      expect(messages.examples.items[example.id]).toBeTruthy();
      expect(getExampleSource(example)).toMatch(
        new RegExp(`^${example.method}\\(`),
      );
      expect(renderExample(example)).not.toMatch(/\u001b\[[0-9;]*m/);
    });
  });

  test.each(["candlestick", "heatmap", "sparkline"] as const)(
    "provides at least 25 %s examples",
    (method) => {
      const examples = EXAMPLE_DEFINITIONS.filter(
        (example) => example.method === method,
      );

      expect(examples.length).toBeGreaterThanOrEqual(25);
      examples.forEach((example) => {
        expect(renderExample(example)).not.toMatch(/\u001b\[[0-9;]*m/);
      });
    },
  );


  test("renders primary pages", async () => {
    renderWithProviders(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: messages.home.title }),
    ).toBeTruthy();
    expect(linkHref(messages.home.primaryAction)).toBe("/playground/6.0.0");
    expect(linkHref(messages.home.secondaryAction)).toBe(SITE_ROUTES.usage);
    expect(linkHref(new RegExp(messages.home.projectArticle.link))).toBe(
      EXTERNAL_LINKS.projectArticle,
    );
    expect(screen.getAllByAltText(messages.home.heroAlt)).toHaveLength(2);
    expect(
      screen.getByRole("heading", { name: messages.home.features.charts.title }),
    ).toBeTruthy();
    cleanup();

    renderWithProviders(<Usage />);
    expect(
      screen.getByRole("heading", { level: 1, name: messages.usage.title }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: messages.usage.install.title }),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("tab").map((tab) => tab.textContent),
    ).toEqual(["npm", "yarn", "pnpm", "npm", "yarn", "pnpm"]);
    // Project install: pixxl's InstallCommand (npm first, like the CLI tabs).
    expect(screen.getByText("npm install simple-ascii-chart")).toBeTruthy();
    expect(
      screen.getByText("npm install --global simple-ascii-chart-cli"),
    ).toBeTruthy();
    expect(screen.getByText(messages.usage.api.limitsTitle)).toBeTruthy();
    expect(
      screen.getByText(/up to 300 columns wide and 150 rows tall/)
    ).toBeTruthy();
    expect(screen.getByText(/20 series and 10,000 points/)).toBeTruthy();
    expect(screen.getByText(/256 KB and GET query strings up to 8,192/)).toBeTruthy();
    cleanup();

    renderWithProviders(
      await VersionedExamples({ params: Promise.resolve({ version: "6.0.0" }) })
    );
    expect(screen.getByText("Examples for 6.0.0")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeTruthy();
    expect(
      within(
        screen.getByRole("navigation", {
          name: messages.documentation.surfaceIndex,
        }),
      )
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual([
      "#plot-examples",
      "#renderchart-examples",
      "#candlestick-examples",
      "#heatmap-examples",
      "#sparkline-examples",
      "#histogram-examples",
    ]);
    expect(
      screen.getAllByText(messages.examples.openInPlayground).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(messages.examples.notShareable)).toBeTruthy();
    cleanup();

    renderWithProviders(
      await DocumentationVersion({
        params: Promise.resolve({ version: "6.0.0" }),
      })
    );
    expect(screen.getByText("Documentation for 6.0.0")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeTruthy();
    expect(screen.getByText(messages.documentation.intro)).toBeTruthy();
    expect(linkHref(messages.documentation.surfaces.plot.title)).toBe(
      "/documentation/6.0.0/plot",
    );
    cleanup();

    renderWithProviders(
      await VersionedPlayground({
        params: Promise.resolve({ version: "6.0.0" }),
      })
    );
    await waitFor(() => {
      expect(screen.getByText("Playground for 6.0.0")).toBeTruthy();
    });
  });

  test("renders layout shell, status pages, and static metadata routes", async () => {
    const layout = RootLayout({ children: <div>content</div> });
    expect(layout.type).toBe("html");
    expect(layout.props["data-accent"]).toBe("green");
    expect(layout.props.children.props.children.props.year).toBe(new Date().getFullYear());
    // Each scheme's page background for the site preset (library tokens).
    expect(viewport.themeColor).toEqual(getThemeColorMeta("green"));
    expect(viewport.themeColor).toEqual([
      { color: getThemeColors("light", "green").background, media: "(prefers-color-scheme: light)" },
      { color: getThemeColors("dark", "green").background, media: "(prefers-color-scheme: dark)" },
    ]);

    render(<NotFound />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeTruthy();
    expect(linkHref("Back to home")).toBe("/");
    // One site-specific secondary action (house 404 recipe).
    expect(linkHref(messages.notFound.secondaryAction)).toBe(
      SITE_ROUTES.documentation,
    );
    expect(notFoundMetadata).toMatchObject({
      robots: { index: false },
      title: en.notFoundPage.title,
    });
    cleanup();

    const reset = vi.fn();
    render(
      <ErrorBoundary
        error={Object.assign(new Error("boom"), { digest: "abc123" })}
        reset={reset}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/abc123/)).toBeTruthy();
    cleanup();

    expect(sitemap().map((entry) => entry.url)).toContain(`${SITE_URL}/usage`);
    expect(sitemap().map((entry) => entry.url)).toContain(
      `${SITE_URL}/documentation/6.0.0/render-chart`
    );
    expect(robots()).toMatchObject({
      host: SITE_URL,
      rules: { allow: "/", disallow: "/api", userAgent: "*" },
    });
    expect(manifest()).toMatchObject({
      display: "standalone",
      name: messages.metadata.applicationName,
      start_url: "/",
    });
    expect(toCanonicalAbsoluteUrl("usage")).toBe(`${SITE_URL}/usage`);
    expect(
      buildPageMetadata({
        description: "No index",
        index: false,
        pathname: "private",
        title: "Private",
      }).robots
    ).toMatchObject({ follow: true, index: false });

    const getResponse = await GET(
      new Request(
        `http://localhost/api?input=${encodeURIComponent(
          JSON.stringify([[1, 1]])
        )}`
      )
    );
    expect(getResponse.status).toBe(200);

    const postResponse = await POST(
      new Request("http://localhost/api", {
        body: JSON.stringify({ input: [[1, 1]], settings: { width: 20 } }),
        method: "POST",
      })
    );
    expect(postResponse.status).toBe(200);
  });

  test("versioned routes expose static params, metadata, redirects, and not-found behavior", async () => {
    expect(generateDocumentationVersionStaticParams()).toEqual([
      { version: "6.0.0" },
      { version: "5.4.0" },
    ]);
    expect(generateExamplesStaticParams()).toEqual([
      { version: "6.0.0" },
      { version: "5.4.0" },
    ]);
    expect(generatePlaygroundStaticParams()).toEqual([
      { version: "6.0.0" },
      { version: "5.4.0" },
    ]);
    expect(generateDocumentationSurfaceStaticParams()).toContainEqual({
      surface: "render-chart",
      version: "6.0.0",
    });
    expect(generateDocumentationSurfaceStaticParams()).toContainEqual({
      surface: "reference",
      version: "5.4.0",
    });

    await expect(
      generateDocumentationVersionMetadata({
        params: Promise.resolve({ version: "6.0.0" }),
      }),
    ).resolves.toMatchObject({
      alternates: { canonical: "/documentation/6.0.0" },
      title: "Documentation for 6.0.0",
    });
    await expect(
      generateDocumentationVersionMetadata({
        params: Promise.resolve({ version: "invalid" }),
      }),
    ).resolves.toEqual({});
    await expect(
      generateDocumentationSurfaceMetadata({
        params: Promise.resolve({ surface: "reference", version: "5.4.0" }),
      }),
    ).resolves.toMatchObject({
      alternates: { canonical: "/documentation/5.4.0/reference" },
      title: "Shared reference (5.4.0)",
    });
    await expect(
      generateDocumentationSurfaceMetadata({
        params: Promise.resolve({ surface: "plot", version: "6.0.0" }),
      }),
    ).resolves.toMatchObject({ title: "plot (6.0.0)" });
    await expect(
      generateDocumentationSurfaceMetadata({
        params: Promise.resolve({ surface: "missing", version: "6.0.0" }),
      }),
    ).resolves.toEqual({});
    await expect(
      generateExamplesMetadata({
        params: Promise.resolve({ version: "5.4.0" }),
      }),
    ).resolves.toMatchObject({
      alternates: { canonical: "/examples/5.4.0" },
      title: "Examples for 5.4.0",
    });
    await expect(
      generateExamplesMetadata({
        params: Promise.resolve({ version: "6.0.0" }),
      }),
    ).resolves.toMatchObject({ title: "Examples for 6.0.0" });
    await expect(
      generateExamplesMetadata({
        params: Promise.resolve({ version: "invalid" }),
      }),
    ).resolves.toEqual({});
    await expect(
      generatePlaygroundMetadata({
        params: Promise.resolve({ version: "5.4.0" }),
      }),
    ).resolves.toMatchObject({
      alternates: { canonical: "/playground/5.4.0" },
      title: "Playground for 5.4.0",
    });
    await expect(
      generatePlaygroundMetadata({
        params: Promise.resolve({ version: "invalid" }),
      }),
    ).resolves.toEqual({});

    expect(() => Documentation()).toThrow(
      "NEXT_REDIRECT:/documentation/6.0.0",
    );
    expect(() => Examples()).toThrow("NEXT_REDIRECT:/examples/6.0.0");
    await expect(
      Playground({
        searchParams: Promise.resolve({
          input: "[[1,2]]",
          option: ["one", "two"],
        }),
      }),
    ).rejects.toThrow(
      "NEXT_REDIRECT:/playground/6.0.0?input=%5B%5B1%2C2%5D%5D&option=one&option=two",
    );
    await expect(
      Playground({
        searchParams: Promise.resolve({ omitted: undefined }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/playground/6.0.0");

    await expect(
      DocumentationVersion({
        params: Promise.resolve({ version: "invalid" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      DocumentationSurface({
        params: Promise.resolve({ surface: "missing", version: "6.0.0" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      VersionedExamples({
        params: Promise.resolve({ version: "invalid" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      VersionedPlayground({
        params: Promise.resolve({ version: "invalid" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    renderWithProviders(
      await DocumentationVersion({
        params: Promise.resolve({ version: "5.4.0" }),
      }),
    );
    expect(
      screen.getByText(messages.documentation.historicalGeneratedNotice),
    ).toBeTruthy();
    cleanup();

    renderWithProviders(
      await DocumentationSurface({
        params: Promise.resolve({ surface: "plot", version: "6.0.0" }),
      }),
    );
    expect(screen.getByText("plot (6.0.0)")).toBeTruthy();
    cleanup();

    renderWithProviders(
      await DocumentationSurface({
        params: Promise.resolve({ surface: "reference", version: "5.4.0" }),
      }),
    );
    expect(screen.getByText("Shared reference (5.4.0)")).toBeTruthy();
    cleanup();
  });


  test("renders complete generated API documentation surfaces", async () => {
    const plot = API_DOCS_BY_VERSION["6.0.0"].find(
      (surface) => surface.id === "plot",
    );
    expect(plot).toBeTruthy();
    const [firstGroup] = plot!.optionGroups;
    const [firstOption] = firstGroup.options;
    const linkedExample = plot!.optionGroups
      .flatMap((group) => group.options)
      .flatMap((option) => option.exampleIds)[0];

    // The library's ApiSurfaceReference with the site's catalog wording.
    renderWithProviders(
      await DocumentationSurface({
        params: Promise.resolve({ surface: "plot", version: "6.0.0" }),
      }),
    );
    const sections = within(
      screen.getByRole("navigation", {
        name: messages.documentation.surfaceIndex,
      }),
    ).getAllByRole("link");
    expect(sections.map((link) => link.getAttribute("href")).slice(0, 3)).toEqual([
      "#signature",
      "#examples",
      `#${apiGroupAnchor(firstGroup.name)}`,
    ]);
    expect(firstGroup.name).toBe("Settings");
    expect(document.getElementById("settings")).toBeTruthy();
    expect(document.getElementById(`settings-${firstOption.anchor}`)).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: messages.documentation.signature }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: messages.documentation.examples }),
    ).toBeTruthy();
    for (const example of plot!.examples) {
      const section = document.getElementById(apiExampleAnchor(example.id));
      expect(section).toBeTruthy();
      expect(within(section!).getByRole("heading").textContent).toBe(
        messages.documentation.exampleTitles[
          example.id as keyof typeof messages.documentation.exampleTitles
        ],
      );
      expect(within(section!).getByText(messages.documentation.source)).toBeTruthy();
      expect(within(section!).getByText(messages.documentation.output)).toBeTruthy();
    }
    expect(screen.getAllByText("width").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Optional").length).toBeGreaterThan(0);
    expect(linkedExample).toBeTruthy();
    expect(
      screen
        .getAllByRole("link", {
          name: messages.documentation.exampleTitles[
            linkedExample as keyof typeof messages.documentation.exampleTitles
          ],
        })[0]
        .getAttribute("href"),
    ).toBe(`#${apiExampleAnchor(linkedExample)}`);
    expect(
      screen.getAllByText(new RegExp(`^${messages.documentation.relatedExamples}`)).length,
    ).toBeGreaterThan(0);
    cleanup();

    renderWithProviders(
      await DocumentationSurface({
        params: Promise.resolve({ surface: "reference", version: "6.0.0" }),
      }),
    );
    expect(
      screen.getByRole("heading", { name: messages.documentation.publicExports }),
    ).toBeTruthy();
    expect(screen.getAllByText("ChartErrorCode").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: messages.documentation.publicTypes }),
    ).toBeTruthy();
  });

  test("renders non-shareable example section without playground action", () => {
    renderWithProviders(
      <ExampleSection
        inputSource="[[0, 1]]"
        optionsSource="{ formatter: () => 'A' }"
        output="terminal output"
        showNotShareable
        title={messages.examples.items.customFormatter}
      />
    );

    expect(screen.getByText(messages.examples.notShareable)).toBeTruthy();
    expect(screen.queryByText(messages.examples.openInPlayground)).toBeNull();
    expect(screen.getByText("terminal output")).toBeTruthy();
  });

  test("historical examples link shareable data to their matching playground", async () => {
    renderWithProviders(
      await VersionedExamples({ params: Promise.resolve({ version: "5.4.0" }) })
    );

    expect(screen.getByText("Examples for 5.4.0")).toBeTruthy();
    const playgroundLinks = screen
      .getAllByText(messages.examples.openInPlayground)
      .map((label) => label.closest("a"));

    expect(playgroundLinks).toHaveLength(15);
    playgroundLinks.forEach((link) => {
      expect(link?.getAttribute("href")).toMatch(
        /^\/playground\/5\.4\.0\?input=/
      );
    });
    expect(screen.getByText(messages.examples.notShareable)).toBeTruthy();
    expect(screen.getAllByText(/8┤/).length).toBeGreaterThan(0);
  });
});

describe("site shell and components", () => {
  test("SiteShell renders the header, skip link, main landmark, and footer", async () => {
    window.history.pushState({}, "", "/documentation/5.4.0/plot");

    render(
      <SiteShell year={2026}>
        <p>Page body</p>
      </SiteShell>,
    );

    // The library's main landmark (APP_MAIN_ID, focusable by the skip link).
    expect(screen.getByRole("main").id).toBe("main");
    expect(screen.getByRole("main").getAttribute("tabindex")).toBe("-1");
    expect(linkHref("Skip to content")).toBe("#main");
    // SiteHeader `logo`: the app icon, decorative, inside the brand link.
    const brand = screen.getByRole("link", { name: PACKAGE_NAME });
    expect(brand.getAttribute("href")).toBe(SITE_ROUTES.home);
    expect(brand.querySelector('[aria-hidden="true"] img')?.getAttribute("src")).toContain(
      "icon.svg",
    );
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    await waitFor(() => {
      expect(
        within(nav)
          .getByRole("link", { name: messages.nav.documentation })
          .getAttribute("aria-current"),
      ).toBe("page");
    });
    expect(
      within(nav).getByRole("link", { name: messages.nav.examples }).getAttribute("href"),
    ).toBe("/examples/5.4.0");
    expect(
      within(nav).getByRole("link", { name: messages.nav.about }).getAttribute("aria-current"),
    ).toBeNull();
    expect(
      (screen.getByLabelText(messages.documentation.versionLabel) as HTMLSelectElement).value,
    ).toBe("5.4.0");

    const footer = screen.getByRole("contentinfo");
    // The family footer: the author linked to gtktsc.com, the MIT licence, public sources.
    expect(
      within(footer).getByRole("link", { name: messages.footer.author }).getAttribute("href"),
    ).toBe("https://gtktsc.com");
    expect(
      within(footer)
        .getByRole("link", { name: messages.footer.license })
        .getAttribute("href"),
    ).toBe(EXTERNAL_LINKS.websiteLicense);
    expect(
      within(footer)
        .getByRole("link", { name: /Support this project/ })
        .getAttribute("href"),
    ).toBe(EXTERNAL_LINKS.support);
    // The year comes from the server (RootLayout), not the client clock.
    expect(within(footer).getByText(/© 2026 Bartosz Gryta\./)).toBeTruthy();
    // FooterBar `source`: both public repositories, then support; no extra link row.
    expect(
      within(footer)
        .getAllByRole("link")
        .map((link) => link.textContent?.replace(/\(opens in a new tab\)/, "").trim())
        .filter((label) => label !== messages.footer.author && label !== messages.footer.license),
    ).toEqual([
      messages.footer.librarySource,
      messages.footer.websiteSource,
      expect.stringMatching(/Support this project/),
    ]);
    // The one house theme control, rendered by SiteHeader.
    expect(
      screen.getByRole("radiogroup", { name: "Theme" }).querySelectorAll('[role="radio"]'),
    ).toHaveLength(3);

    applyLibraryVersion("6.0.0");
  });

  test("SiteShell theme switcher persists light, dark, and system", () => {
    render(
      <SiteShell year={2026}>
        <p>Page body</p>
      </SiteShell>,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(document.cookie).toContain(`${THEME_KEY}=dark`);

    fireEvent.click(screen.getByRole("radio", { name: "System" }));
    expect(localStorage.getItem(THEME_KEY)).toBe("system");
  });

  test("home link is active only on the home page", () => {
    window.history.pushState({}, "", SITE_ROUTES.home);

    render(
      <SiteShell year={2026}>
        <p>Home</p>
      </SiteShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(
      within(nav).getByRole("link", { name: messages.nav.about }).getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(nav).getByRole("link", { name: messages.nav.usage }).getAttribute("aria-current"),
    ).toBeNull();
  });

  test("JsonLd escapes unsafe script payloads", () => {
    const { container } = render(<JsonLd data={{ name: "<script>" }} />);
    const script = container.querySelector("script");

    expect(script?.type).toBe("application/ld+json");
    expect(script?.innerHTML).toContain("\\u003cscript>");
    expect(script?.innerHTML).not.toContain("<script>");
  });

  test("AboutDemoImage renders both theme variants for CSS to pick, lazily", () => {
    render(<AboutDemoImage alt="demo" />);

    expect(
      screen.getAllByAltText("demo").map((image) => [
        image.getAttribute("data-theme-variant"),
        image.getAttribute("src"),
        image.getAttribute("loading"),
      ]),
    ).toEqual([
      ["light", "/about-demo-light.webp", "lazy"],
      ["dark", "/about-demo-dark.webp", "lazy"],
    ]);
  });

  test("AboutDemoImage sources are 2x animated WebP recordings", () => {
    for (const variant of ["light", "dark"]) {
      const file = readFileSync(join(process.cwd(), "public", `about-demo-${variant}.webp`));
      // RIFF/WEBP with a VP8X header: animation flag set, canvas 1280x720 (24-bit, minus one).
      expect(file.toString("ascii", 0, 4)).toBe("RIFF");
      expect(file.toString("ascii", 8, 16)).toBe("WEBPVP8X");
      expect(file[20] & 0x02).toBe(0x02);
      expect(file.readUIntLE(24, 3) + 1).toBe(1280);
      expect(file.readUIntLE(27, 3) + 1).toBe(720);
      expect(existsSync(join(process.cwd(), "public", `about-demo-${variant}.gif`))).toBe(false);
    }
  });

  test("library version store validates, persists, and notifies", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToLibraryVersion(listener);

    expect(isLibraryVersion("6.0.0")).toBe(true);
    expect(isLibraryVersion("7.0.0")).toBe(false);
    expect(getServerLibraryVersionSnapshot()).toBe("6.0.0");

    applyLibraryVersion("5.4.0", true);
    expect(getLibraryVersionSnapshot()).toBe("5.4.0");
    expect(localStorage.getItem(LIBRARY_VERSION_STORAGE_KEY)).toBe("5.4.0");
    expect(readPreferredLibraryVersion()).toBe("5.4.0");
    expect(listener).toHaveBeenCalledTimes(1);

    applyLibraryVersion("7.0.0", true);
    expect(getLibraryVersionSnapshot()).toBe("5.4.0");
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    applyLibraryVersion("6.0.0");
  });
});

describe("playground components and hooks", () => {
  test("usePlaygroundState reads URL query values", () => {
    const input = [[9, 9]];
    const options = { height: 4, width: 12 };
    window.history.pushState(
      {},
      "",
      `/playground?input=${encodeURIComponent(
        JSON.stringify(input)
      )}&options=${encodeURIComponent(JSON.stringify(options))}`
    );

    const { result } = renderHook(() => usePlaygroundState());

    expect(result.current.input).toEqual(input);
    expect(result.current.options).toEqual(options);
    expect(result.current.limited).toBe(false);
  });

  test("usePlaygroundState clamps oversized shared links", () => {
    const input = Array.from({ length: 12_000 }, (_, index) => [index, 1]);
    const options = { height: 20000, width: 20000 };
    window.history.pushState(
      {},
      "",
      `/playground?input=${encodeURIComponent(
        JSON.stringify(input)
      )}&options=${encodeURIComponent(JSON.stringify(options))}`
    );

    const { result } = renderHook(() => usePlaygroundState());

    expect(result.current.limited).toBe(true);
    expect(result.current.input).toHaveLength(10_000);
    expect(result.current.options).toEqual({ height: 150, width: 300 });
  });

  test("usePlaygroundState falls back on malformed URL values", () => {
    window.history.pushState({}, "", "/playground?input={bad&options={bad");

    const { result } = renderHook(() => usePlaygroundState());

    expect(result.current.input).toEqual(DEFAULT_PLAYGROUND_INPUT);
    expect(result.current.options).toEqual(DEFAULT_PLAYGROUND_OPTIONS);
  });

  test("useEditablePlot runs editor code, validation, and syntax errors", async () => {
    const { result } = renderHook(() =>
      useEditablePlot({
        input: [[1, 1]],
        options: { height: 4, width: 12 },
      })
    );
    let shortcutHandler: (() => void | Promise<void>) | undefined;
    const inputEditorDomNode = document.createElement("div");
    const inputEditorTextarea = document.createElement("textarea");
    inputEditorDomNode.append(inputEditorTextarea);
    const optionsEditorDomNode = document.createElement("div");
    const optionsEditorTextarea = document.createElement("textarea");
    optionsEditorDomNode.append(optionsEditorTextarea);
    const inputEditor = {
      addCommand: vi.fn(
        (_shortcut: number, callback: () => void | Promise<void>) => {
          shortcutHandler = callback;
        }
      ),
      getAction: () => ({ run: vi.fn(async () => undefined) }),
      getDomNode: () => inputEditorDomNode,
      getValue: vi.fn(() => "const input = [[1, 2], [2, 4]]"),
      updateOptions: vi.fn(),
    };
    const optionsEditor = {
      addCommand: vi.fn(),
      getAction: () => ({ run: vi.fn(async () => undefined) }),
      getDomNode: () => optionsEditorDomNode,
      getValue: vi.fn(() => "const options = { width: 16, height: 6 }"),
      updateOptions: vi.fn(),
    };

    act(() => {
      result.current.mountInputEditor(inputEditor as never);
      result.current.mountOptionsEditor(optionsEditor as never);
      result.current.runCode();
    });
    expect(inputEditorTextarea.id).toBe("playground-input-code");
    expect(inputEditorTextarea.name).toBe("playground-input-code");
    expect(optionsEditorTextarea.id).toBe("playground-options-code");
    expect(optionsEditorTextarea.name).toBe("playground-options-code");
    expect(result.current.chart).toMatch(/[┤▲▶]/);
    expect(result.current.error).toBeNull();
    const lastChart = result.current.chart;

    // Errors never replace the chart text: the last chart stays.
    inputEditor.getValue.mockReturnValue("const input = 1");
    act(() => {
      result.current.runCode();
    });
    expect(result.current.error).toBe(messages.editablePlot.validationError);
    expect(result.current.chart).toBe(lastChart);

    inputEditor.getValue.mockReturnValue("const input = [");
    act(() => {
      result.current.runCode();
    });
    expect(result.current.error).toMatch(/^Error:/);
    expect(result.current.chart).toBe(lastChart);

    inputEditor.getValue.mockReturnValue("const input = [[2, 2]]");
    optionsEditor.getValue.mockReturnValue(
      "const options = { width: 12, height: 4 }"
    );
    const saveShortcut = inputEditor.addCommand.mock.calls.find(
      ([shortcut]) => shortcut === (2048 | 83),
    )?.[1];
    shortcutHandler = saveShortcut;
    await act(async () => {
      await shortcutHandler?.();
    });
    expect(result.current.chart).toMatch(/[┤▲▶]/);
    expect(result.current.chart).not.toBe(lastChart);
    expect(result.current.error).toBeNull();
  });

  test("useEditablePlot clamps oversized runs and clears the notice afterwards", () => {
    const { result } = renderHook(() =>
      useEditablePlot({
        input: [[1, 1]],
        options: { height: 4, width: 12 },
      })
    );
    const inputEditor = {
      addCommand: vi.fn(),
      getAction: () => ({ run: vi.fn(async () => undefined) }),
      getDomNode: () => null,
      getValue: vi.fn(() => "const input = [[0, 0], [1, 100000000]]"),
      updateOptions: vi.fn(),
    };
    const optionsEditor = {
      addCommand: vi.fn(),
      getAction: () => ({ run: vi.fn(async () => undefined) }),
      getDomNode: () => null,
      getValue: vi.fn(() => "const options = { width: 20000 }"),
      updateOptions: vi.fn(),
    };

    expect(result.current.limited).toBe(false);

    act(() => {
      result.current.mountInputEditor(inputEditor as never);
      result.current.mountOptionsEditor(optionsEditor as never);
      result.current.runCode();
    });
    expect(result.current.limited).toBe(true);
    expect(result.current.chart).toMatch(/[┤▲▶]/);
    expect(result.current.chart.split("\n").length).toBeLessThan(160);

    optionsEditor.getValue.mockReturnValue("const options = 1");
    act(() => {
      result.current.runCode();
    });
    expect(result.current.error).toBe(messages.editablePlot.validationError);

    inputEditor.getValue.mockReturnValue("const input = [[1, 2], [2, 4]]");
    optionsEditor.getValue.mockReturnValue("const options = { width: 16, height: 6 }");
    act(() => {
      result.current.runCode();
    });
    expect(result.current.limited).toBe(false);
  });

  test("DynamicEditablePlot shows the limit notice for clamped links", () => {
    render(
      <DynamicEditablePlot
        input={[[1, 1]]}
        limited
        options={{ height: 4, width: 12 }}
        version="6.0.0"
      />
    );

    expect(screen.getByRole("status").textContent).toContain(
      "Chart reduced to fit the playground limits: up to 300 columns, 150 rows, 20 series, and 10,000 points."
    );
  });

  test("monacoSetup bundles workers and hands the loader the local monaco", () => {
    const created: Array<{ options: WorkerOptions; url: string }> = [];
    vi.stubGlobal(
      "Worker",
      class {
        constructor(url: URL, options: WorkerOptions) {
          created.push({ options, url: url.toString() });
        }
      }
    );

    createMonacoWorker("workerMain.js", "javascript");
    createMonacoWorker("workerMain.js", "editorWorkerService");
    vi.unstubAllGlobals();

    expect(created).toEqual([
      {
        options: { name: "javascript", type: "module" },
        url: expect.stringMatching(
          /monaco-editor\/esm\/vs\/language\/typescript\/ts\.worker\.js/
        ),
      },
      {
        options: { name: "editorWorkerService", type: "module" },
        url: expect.stringMatching(
          /monaco-editor\/esm\/vs\/editor\/editor\.worker\.js/
        ),
      },
    ]);
    expect(created.every(({ url }) => !url.includes("jsdelivr"))).toBe(true);

    const scope = {} as typeof globalThis;
    configureMonaco(scope);
    expect(scope.MonacoEnvironment?.getWorker).toBe(createMonacoWorker);
    expect(loader.config).toHaveBeenCalledWith({
      monaco: expect.objectContaining({
        KeyMod: { CtrlCmd: 2048, Shift: 1024, WinCtrl: 256 },
      }),
    });
  });

  test("DynamicEditablePlot renders editors and updates output", async () => {
    render(
      <DynamicEditablePlot
        input={[[1, 1]]}
        options={{ height: 4, width: 12 }}
        version="6.0.0"
      />
    );

    expect(screen.getByText(messages.editablePlot.runAction)).toBeTruthy();
    const editors = [
      screen.getByLabelText(messages.editablePlot.inputEditorLabel),
      screen.getByLabelText(messages.editablePlot.optionsEditorLabel),
    ];
    expect(editors[0]?.id).toBe("playground-input-code");
    expect(editors[0]?.getAttribute("name")).toBe("playground-input-code");
    expect(editors[1]?.id).toBe("playground-options-code");
    expect(editors[1]?.getAttribute("name")).toBe("playground-options-code");
    fireEvent.click(screen.getByText(messages.editablePlot.runAction));

    await waitFor(() => {
      expect(screen.getByText(messages.common.output)).toBeTruthy();
    });
  });

  test("EditablePlot wrapper loads dynamic component", async () => {
    render(
      <EditablePlot
        input={[[1, 1]]}
        options={{ height: 4, width: 12 }}
        version="6.0.0"
      />
    );

    await waitFor(() => {
      expect(screen.getByText(messages.editablePlot.runAction)).toBeTruthy();
    });
  });

  test("editor theme follows the resolved site theme", () => {
    expect(editorTheme("dark")).toBe("vs-dark");
    expect(editorTheme("light")).toBe("light");
    expect(editorTheme(undefined)).toBe("light");
  });

  test("PlaygroundClient renders selected version and editable plot", async () => {
    renderWithProviders(<PlaygroundClient version="5.4.0" />);

    await waitFor(() => {
      expect(screen.getByText("Playground for 5.4.0")).toBeTruthy();
      expect(screen.getByText(messages.editablePlot.keyboardHint)).toBeTruthy();
      expect(screen.getByText(messages.editablePlot.runAction)).toBeTruthy();
    });
  });
});

