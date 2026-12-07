import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import GlobalError from "../app/global-error";
import { SITE_ACCENT } from "../lib/siteConstants";

test("global-error renders its own document with the site accent, theme script and a retry", () => {
  const reset = vi.fn();
  const element = GlobalError({
    error: Object.assign(new Error("layout failed"), { digest: "d1" }),
    reset,
  }) as ReactElement<{ reset: () => void }>;
  const markup = renderToStaticMarkup(element);

  expect(markup).toMatch(/^<html[^>]* lang="en"/);
  // The theme script applies the stored theme and the site accent before
  // paint, with the same settings as SiteShell (no stored accent or density).
  expect(markup).toContain(
    `{"a":"${SITE_ACCENT}","ak":null,"at":"data-resolved-theme","c":"pixxl-theme"`,
  );
  expect(markup).toContain(`"dk":null`);
  expect(markup).toContain("Try again");
  expect(markup).toContain("d1");
  expect(element.props.reset).toBe(reset);
});
