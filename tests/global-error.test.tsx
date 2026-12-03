import type { ReactElement, ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import GlobalError from "../app/global-error";
import {
  LIBRARY_VERSION_STORAGE_KEY,
  applyLibraryVersion,
  readPreferredLibraryVersion,
} from "../components/libraryVersionStore";
import { LATEST_DOCUMENTATION_VERSION } from "../lib/documentationVersions.mjs";
import { SITE_ACCENT } from "../lib/siteConstants";

type HtmlElement = ReactElement<{
  children: ReactElement<{ children: ReactNode }>;
  "data-accent": string;
  lang: string;
}>;

test("global-error renders its own document with the site accent and a retry", () => {
  const reset = vi.fn();
  const html = GlobalError({
    error: Object.assign(new Error("layout failed"), { digest: "d1" }),
    reset,
  }) as HtmlElement;

  expect(html.type).toBe("html");
  expect(html.props.lang).toBe("en");
  expect(html.props["data-accent"]).toBe(SITE_ACCENT);

  // Render the <body> content only: jsdom already provides <html>/<body>.
  render(<>{html.props.children.props.children}</>);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(reset).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/d1/)).toBeTruthy();
});

test("blocked storage falls back to the latest version instead of throwing", () => {
  const getItem = vi
    .spyOn(Storage.prototype, "getItem")
    .mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
  const setItem = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });

  expect(readPreferredLibraryVersion()).toBe(LATEST_DOCUMENTATION_VERSION);
  expect(() =>
    applyLibraryVersion(LATEST_DOCUMENTATION_VERSION, true),
  ).not.toThrow();
  expect(getItem).toHaveBeenCalledWith(LIBRARY_VERSION_STORAGE_KEY);
  expect(setItem).toHaveBeenCalledWith(
    LIBRARY_VERSION_STORAGE_KEY,
    LATEST_DOCUMENTATION_VERSION,
  );
});
