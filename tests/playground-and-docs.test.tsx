import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { SitePreferencesProvider } from "@pixxl-tools/components";
import { useSearchParams } from "next/navigation";
import { metadata as rootMetadata } from "../app/layout";
import PlaygroundClient from "../app/playground/PlaygroundClient";
import { canEvaluateEditorCode } from "../app/playground/useDocumentPolicyGuard";
import { EXAMPLE_DEFINITIONS, getExampleSource } from "../app/examples/exampleData";
import historicalSources from "../docs/versions/5.4.0/example-sources.json";
import DynamicEditablePlot from "../components/DynamicEditablePlot";
import UnavailableSurfaceNotice from "../components/UnavailableSurfaceNotice";
import { siteMetadata } from "../lib/seoMetadata";
import { buildPlaygroundHref, toJavaScriptLiteral } from "../lib/optionsSerialization.mjs";
import { SITE_ACCENT } from "../lib/siteConstants";
import messages from "../messages/en.json";

const copy = messages.editablePlot;

function withProviders(ui: React.ReactNode) {
  return <SitePreferencesProvider accent={SITE_ACCENT}>{ui}</SitePreferencesProvider>;
}

/** Next's `useSearchParams` during a client-side navigation to `href`. */
function navigatingTo(href: string) {
  const query = new URL(href, "https://example.test").searchParams;
  vi.mocked(useSearchParams).mockImplementation(
    () => query as unknown as ReturnType<typeof useSearchParams>,
  );
}

function inputEditor() {
  return screen.getByLabelText(copy.inputEditorLabel) as HTMLTextAreaElement;
}

function optionsEditor() {
  return screen.getByLabelText(copy.optionsEditorLabel) as HTMLTextAreaElement;
}

describe("Open in playground loads the example", () => {
  const areaFill = EXAMPLE_DEFINITIONS.find((example) => example.id === "areaFill");
  if (!areaFill || areaFill.method !== "plot") throw new Error("areaFill example missing");
  const href = buildPlaygroundHref(areaFill.input, areaFill.options, "6.0.0");
  if (!href) throw new Error("areaFill must be shareable");

  test("reads the destination query, not window.location, while navigating", async () => {
    // The click happened on /examples: the browser URL has not changed yet.
    window.history.pushState({}, "", "/examples/6.0.0");
    navigatingTo(href);

    try {
      render(withProviders(<PlaygroundClient version="6.0.0" />));

      await waitFor(() => {
        expect(inputEditor().value).toBe(
          `const input = ${JSON.stringify(areaFill.input)};`,
        );
      });
      expect(optionsEditor().value).toBe(
        `const options = ${JSON.stringify(areaFill.options)};`,
      );
    } finally {
      vi.mocked(useSearchParams).mockReset();
      vi.mocked(useSearchParams).mockImplementation(
        () => new URLSearchParams(window.location.search) as never,
      );
    }
  });

  test("a new query on the same page starts the editors afresh", async () => {
    navigatingTo("/playground/6.0.0");

    try {
      const view = render(withProviders(<PlaygroundClient version="6.0.0" />));
      await waitFor(() => {
        expect(inputEditor().value).toBe("const input = [[1,2],[2,4],[3,6],[4,8]];");
      });

      navigatingTo(href);
      view.rerender(withProviders(<PlaygroundClient version="6.0.0" />));

      await waitFor(() => {
        expect(inputEditor().value).toBe(
          `const input = ${JSON.stringify(areaFill.input)};`,
        );
      });
    } finally {
      vi.mocked(useSearchParams).mockReset();
      vi.mocked(useSearchParams).mockImplementation(
        () => new URLSearchParams(window.location.search) as never,
      );
    }
  });
});

describe("the editors do not trap Tab", () => {
  test("each editor has its own name and Tab moves focus until Ctrl+M", async () => {
    const { mountedEditors } = (await import("@monaco-editor/react")) as unknown as {
      mountedEditors: Array<{
        addCommand: ReturnType<typeof vi.fn>;
        updateOptions: ReturnType<typeof vi.fn>;
      }>;
    };
    mountedEditors.length = 0;

    render(withProviders(
      <DynamicEditablePlot input={[[1, 1]]} options={{ height: 4, width: 12 }} version="6.0.0" />,
    ));

    expect(inputEditor()).toBeTruthy();
    expect(optionsEditor()).toBeTruthy();
    await waitFor(() => expect(mountedEditors).toHaveLength(2));
    mountedEditors.forEach((editor) => {
      expect(editor.updateOptions).toHaveBeenCalledWith({ tabFocusMode: true });
    });
    expect(screen.getByText(copy.tabMovesFocusHint)).toBeTruthy();

    // Ctrl+M (and Monaco's macOS Ctrl+Shift+M) toggle what Tab does.
    const ctrlM = 256 | 43;
    const [first] = mountedEditors;
    const toggle = first?.addCommand.mock.calls.find(([key]) => key === ctrlM)?.[1] as
      | (() => void)
      | undefined;
    expect(first?.addCommand.mock.calls.some(([key]) => key === (256 | 1024 | 43))).toBe(true);
    act(() => toggle?.());

    mountedEditors.forEach((editor) => {
      expect(editor.updateOptions).toHaveBeenLastCalledWith({ tabFocusMode: false });
    });
    const hint = screen.getByText(copy.tabIndentsHint);
    expect(hint.getAttribute("aria-live")).toBe("polite");
  });
});

describe("playground output and layout", () => {
  test("an error shows a danger alert and dims the last chart", async () => {
    render(withProviders(
      <DynamicEditablePlot input={[[1, 1], [2, 3]]} options={{ height: 4, width: 12 }} version="6.0.0" />,
    ));

    const chartBefore = screen.getByText(/[┤▲▶]/, { selector: "code, pre, *" });
    expect(screen.queryByRole("alert")).toBeNull();

    fireEvent.change(inputEditor(), { target: { value: "const input = [" } });
    fireEvent.click(screen.getByRole("button", { name: copy.runAction }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(copy.errorTitle);
    expect(alert.textContent).toMatch(/Error:/);
    const stale = document.querySelector(".playground-chart");
    expect(stale?.getAttribute("data-stale")).toBe("true");
    expect(stale?.textContent).toContain(copy.staleOutput);
    expect(chartBefore.textContent).toMatch(/[┤▲▶]/);
  });

  test("after each run a polite status next to Run says where the result is", async () => {
    render(withProviders(
      <DynamicEditablePlot input={[[1, 1], [2, 3]]} options={{ height: 4, width: 12 }} version="6.0.0" />,
    ));

    const status = document.querySelector(".playground-run-status");
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(status?.textContent).toBe("");

    const run = screen.getByRole("button", { name: copy.runAction });
    fireEvent.click(run);
    await waitFor(() => expect(status?.textContent?.trim()).toBe(copy.runUpdated));

    fireEvent.change(inputEditor(), { target: { value: "const input = [" } });
    fireEvent.click(run);
    await waitFor(() => expect(status?.textContent?.trim()).toBe(copy.runFailed));

    // The same result again is announced again (the text changes invisibly).
    const before = status?.textContent;
    fireEvent.click(run);
    await waitFor(() => expect(status?.textContent).not.toBe(before));
    expect(status?.textContent?.trim()).toBe(copy.runFailed);
  });

  test("Run comes before the editors and the keyboard hints hide on touch", () => {
    render(withProviders(
      <DynamicEditablePlot input={[[1, 1]]} options={{ height: 4, width: 12 }} version="6.0.0" />,
    ));

    const run = screen.getByRole("button", { name: copy.runAction });
    expect(
      run.compareDocumentPosition(inputEditor()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const css = fs.readFileSync(path.join(process.cwd(), "app/site.css"), "utf8");
    expect(css).toMatch(
      /@media \(hover: none\) and \(pointer: coarse\) \{\s*\.playground-keyboard-hints \{\s*display: none;/,
    );
  });

  test("editor code can run in the test document", () => {
    expect(canEvaluateEditorCode()).toBe(true);
  });
});

describe("switching to a version without the guide says so", () => {
  test("names the guide and the version that added it", () => {
    window.history.pushState({}, "", "/documentation/5.4.0?unavailable=heatmap");
    render(<UnavailableSurfaceNotice version="5.4.0" />);

    expect(screen.getByText(
      "There is no heatmap page in the 5.4.0 documentation: it was added in 6.0.0.",
    )).toBeTruthy();
  });

  test("stays hidden for guides the version has and for unknown values", () => {
    window.history.pushState({}, "", "/documentation/5.4.0?unavailable=plot");
    const { container, rerender } = render(<UnavailableSurfaceNotice version="5.4.0" />);
    expect(container.textContent).toBe("");

    window.history.pushState({}, "", "/documentation/5.4.0?unavailable=%3Cscript%3E");
    rerender(<UnavailableSurfaceNotice version="5.4.0" />);
    expect(container.textContent).toBe("");
  });
});

describe("example sources print compactly", () => {
  test("coordinate pairs and small objects stay on one line", () => {
    expect(toJavaScriptLiteral([[1, 2], [2, 4]])).toBe("[\n  [1, 2],\n  [2, 4]\n]");
    expect(toJavaScriptLiteral({ thresholds: [{ y: 5 }], width: 30 })).toBe(
      "{\n  thresholds: [\n    { y: 5 }\n  ],\n  width: 30\n}",
    );
  });

  test("no example source prints a lone number on a line", () => {
    const loneNumber = /^\s*-?\d+(\.\d+)?,?$/m;

    EXAMPLE_DEFINITIONS.forEach((example) => {
      expect(getExampleSource(example)).not.toMatch(loneNumber);
    });
    Object.values(historicalSources).forEach(({ input, options }) => {
      expect(input).not.toMatch(loneNumber);
      expect(options).not.toMatch(loneNumber);
    });
  });
});

describe("one title format", () => {
  test("pages read 'Page – simple-ascii-chart', the landing page has the tagline", () => {
    expect(rootMetadata.title).toEqual({
      default: `simple-ascii-chart – ${messages.metadata.tagline}`,
      template: "%s – simple-ascii-chart",
    });
    const usage = siteMetadata.page({ description: "d", path: "/usage", title: "Usage" });
    expect(usage.title).toEqual({ absolute: usage.openGraph?.title });
    expect(usage.openGraph?.title).toBe("Usage – simple-ascii-chart");
    const home = siteMetadata.page({ description: "d", path: "/" });
    expect(home.title).toEqual({ absolute: home.openGraph?.title });
    expect(home.openGraph?.title).toBe(`simple-ascii-chart – ${messages.metadata.tagline}`);
  });
});

describe("every documented example has a title", () => {
  test("headings and 'Used in' links are never empty, in any version", async () => {
    const { API_DOCS_BY_VERSION } = await import("../app/generated/api-docs");
    const titles: Record<string, string> = messages.documentation.exampleTitles;
    const ids = Object.values(API_DOCS_BY_VERSION).flatMap((surfaces) =>
      surfaces.flatMap((surface) => [
        ...surface.examples.map((example) => example.id),
        ...surface.optionGroups.flatMap((group) =>
          group.options.flatMap((option) => option.exampleIds),
        ),
      ]),
    );

    expect(ids.length).toBeGreaterThan(0);
    ids.forEach((id) => expect(titles[id], id).toBeTruthy());
  });
});

describe("running text has a measure", () => {
  test("the library caps section paragraphs and project card descriptions; the site adds no override", () => {
    const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");
    const library = "node_modules/@pixxl-tools/components/dist/css";
    expect(read(`${library}/core.css`)).toContain(".pixxl-page-section-body :where(p.pixxl-text)");
    expect(read(`${library}/site.css`)).toMatch(
      /\.pixxl-project-card-description\{[^}]*max-inline-size:var\(--pixxl-prose-measure/,
    );
    const siteCss = read("app/site.css");
    expect(siteCss).not.toContain("p.pixxl-text");
    expect(siteCss).not.toContain(".pixxl-project-card-description");
  });
});
