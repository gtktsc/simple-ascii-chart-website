#!/usr/bin/env node
/**
 * Records the home-page hero demo (public/about-demo-{light,dark}.webp): a terminal-style window
 * with a simple-ascii-chart sine/cosine plot whose phase moves. Each frame is the real `plot()`
 * output, screenshotted at 2x DPR (1280x720) and packed into an animated WebP that plays LOOPS
 * times and then stops (under five seconds in all, so it needs no pause control). The first
 * frame is also saved as a still (public/about-demo-{light,dark}-still.webp), which the page
 * shows instead when the visitor prefers reduced motion.
 *
 * Needs two tools that are not dependencies of this site:
 * - Playwright with Chromium. Set PLAYWRIGHT_PACKAGE to a Playwright (or @playwright/test)
 *   package directory if `playwright` does not resolve from here.
 * - `img2webp` and `cwebp` from libwebp on PATH (e.g. `brew install webp`).
 *
 * Usage: PLAYWRIGHT_PACKAGE=/path/to/node_modules/playwright node scripts/record-home-demo.mjs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { plot } from "simple-ascii-chart";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FRAMES = 12;
const FRAME_MS = 125;
/** 3 plays of 12 frames at 125 ms: 4.5 s, then the animation rests on its last frame. */
const LOOPS = 3;
const POINTS = 40;
const VIEWPORT = { height: 360, width: 640 };

const THEMES = {
  dark: {
    axis: "#afbdc8", bar: "#172938", blue: "#5dc8ff", body: "#101f2b", border: "#2f4352",
    dots: ["#ff6b67", "#ffcc4d", "#37d67a"], page: "#0b151d", red: "#ff5d5d", title: "#c6d3dd",
  },
  light: {
    axis: "#5b6872", bar: "#eef3f7", blue: "#1167c4", body: "#ffffff", border: "#d7dee5",
    dots: ["#e95454", "#e8b33f", "#32b66b"], page: "#f7fafc", red: "#c92323", title: "#46535e",
  },
};

const ANSI_CLASS = { 31: "red", 34: "blue" };

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** plot() colours series with ANSI escapes; turn them into spans the page styles per theme. */
const ansiToHtml = (text) => {
  let html = "";
  let open = false;
  for (const part of text.split(/(\u001b\[\d+m)/)) {
    const code = /^\u001b\[(\d+)m$/.exec(part)?.[1];
    if (code === undefined) {
      html += escapeHtml(part);
      continue;
    }
    if (open) html += "</span>";
    open = code in ANSI_CLASS;
    if (open) html += `<span class="${ANSI_CLASS[code]}">`;
  }
  return open ? `${html}</span>` : html;
};

const frame = (index) => {
  const phase = (index / FRAMES) * 2 * Math.PI;
  const series = [Math.sin, Math.cos].map((wave) =>
    Array.from({ length: POINTS }, (_, x) => [x, wave((x / (POINTS - 1)) * 2 * Math.PI + phase)]),
  );
  return plot(series, {
    color: ["ansiRed", "ansiBlue"],
    height: 17,
    hideXAxisTicks: true,
    hideYAxisTicks: true,
    legend: { position: "bottom", series: ["Sine", "Cosine"] },
    width: 78,
    yRange: [-1, 1],
  }).replace(/^\n+/, "");
};

const page = (theme) => `<!doctype html><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 10px; background: ${theme.page}; }
  .window { height: 340px; overflow: hidden; border: 1px solid ${theme.border}; border-radius: 10px; background: ${theme.body}; }
  .bar { display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 14px; border-bottom: 1px solid ${theme.border}; background: ${theme.bar}; }
  .dot { width: 9px; height: 9px; border-radius: 50%; }
  .title { margin-left: 10px; color: ${theme.title}; font: 600 12px/1 Menlo, monospace; }
  pre { margin: 0; padding: 16px; color: ${theme.axis}; font: 12px/13px Menlo, monospace; }
  .red { color: ${theme.red}; } .blue { color: ${theme.blue}; }
</style><div class="window"><div class="bar">${theme.dots
  .map((color) => `<span class="dot" style="background:${color}"></span>`)
  .join("")}<span class="title">simple-ascii-chart demo</span></div><pre id="chart"></pre></div>`;

// Throws "Cannot find module" when Playwright is missing: see PLAYWRIGHT_PACKAGE above.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE ?? "playwright");

const browser = await chromium.launch();
try {
  for (const [name, theme] of Object.entries(THEMES)) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `about-demo-${name}-`));
    const tab = await browser.newPage({ deviceScaleFactor: 2, viewport: VIEWPORT });
    await tab.setContent(page(theme));
    const files = [];
    for (let index = 0; index < FRAMES; index += 1) {
      await tab.$eval("#chart", (node, html) => (node.innerHTML = html), ansiToHtml(frame(index)));
      const file = path.join(dir, `${String(index).padStart(2, "0")}.png`);
      await tab.screenshot({ path: file });
      files.push(file);
    }
    await tab.close();
    const output = path.join(ROOT, "public", `about-demo-${name}.webp`);
    execFileSync("img2webp", ["-loop", String(LOOPS), "-min_size", "-d", String(FRAME_MS), "-lossless", "-q", "100", "-m", "6", ...files, "-o", output]);
    const still = path.join(ROOT, "public", `about-demo-${name}-still.webp`);
    execFileSync("cwebp", ["-quiet", "-lossless", "-q", "100", "-m", "6", files[0], "-o", still]);
    fs.rmSync(dir, { force: true, recursive: true });
    console.log(`${path.relative(ROOT, output)}: ${FRAMES} frames, ${LOOPS} plays, ${fs.statSync(output).size} bytes`);
    console.log(`${path.relative(ROOT, still)}: ${fs.statSync(still).size} bytes`);
  }
} finally {
  await browser.close();
}
