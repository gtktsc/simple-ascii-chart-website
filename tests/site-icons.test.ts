import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { metadata } from "../app/layout";
import manifest from "../app/manifest";
import { getThemeColors } from "@pixxl-tools/components/tokens";
import { SITE_ACCENT } from "../lib/siteConstants";

const root = process.cwd();
const publicFile = (url: string) => path.join(root, "public", url);

type IconEntry = { type?: string; url: string };

test("every icon in the metadata and the manifest is served from public/", () => {
  const icons = metadata.icons as { apple: IconEntry[]; icon: IconEntry[] };
  const manifestIcons = manifest().icons ?? [];
  const urls = [
    ...icons.icon.map((icon) => icon.url),
    ...icons.apple.map((icon) => icon.url),
    ...manifestIcons.map((icon) => icon.src),
  ];

  for (const url of urls) {
    expect(fs.existsSync(publicFile(url)), url).toBe(true);
  }
  // `sizes` matches each file: the .ico holds 16, 32 and 48 px, the SVG scales to any size.
  expect(icons.icon).toEqual([
    { sizes: "16x16 32x32 48x48", url: "/favicon.ico" },
    { sizes: "any", type: "image/svg+xml", url: "/icon.svg" },
  ]);
  expect(manifestIcons).toContainEqual(
    expect.objectContaining({ purpose: "maskable", src: "/icon-maskable-512.png" }),
  );
});

test("favicon.ico holds the 16, 32 and 48 px renders", () => {
  const ico = fs.readFileSync(publicFile("/favicon.ico"));
  const count = ico.readUInt16LE(4);
  const sizes = Array.from({ length: count }, (_, index) => ico[6 + index * 16]);
  expect(sizes).toEqual([16, 32, 48]);
});

test("the old icon set is gone (a Next app/favicon.ico would add a second link)", () => {
  for (const file of [
    "app/favicon.ico",
    "app/icon.png",
    "app/apple-icon.png",
    "public/android-chrome-192x192.png",
    "public/android-chrome-512x512.png",
    "public/favicon-16x16.png",
    "public/favicon-32x32.png",
  ]) {
    expect(fs.existsSync(path.join(root, file)), file).toBe(false);
  }
});

test("icon.svg is the accent tile and the header shows it as the library logo", () => {
  const svg = fs.readFileSync(publicFile("/icon.svg"), "utf8");
  // The tile is the light accent of the site preset, not a hand-copied hex.
  const { accent } = getThemeColors("light", SITE_ACCENT);
  expect(svg).toContain(`<rect width="512" height="512" rx="112" fill="${accent}"/>`);

  // A path: SiteHeader renders it as the decorative 32 px logo.
  const shell = fs.readFileSync(path.join(root, "components/SiteShell.tsx"), "utf8");
  expect(shell).toContain('logo="/icon.svg"');
});

test("manifest colours are the library's light page background for the site preset", () => {
  const { background } = getThemeColors("light", SITE_ACCENT);
  expect(background).toBe("#f5f7fa");
  expect(manifest()).toMatchObject({ background_color: background, theme_color: background });
});
