import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { EXTERNAL_LINKS } from "../lib/siteConstants";
import { createSoftwareSourceCodeStructuredData } from "../lib/structuredData";

/** gtktsc repositories anyone can open; every other one is private (a link would 404). */
const PUBLIC_REPOSITORIES = [
  "particles-canvas",
  "run-chart",
  "simple-ascii-chart",
  "simple-ascii-chart-cli",
  "simple-ascii-chart-website",
  "simple-csv-tools",
];

const root = process.cwd();

function listFiles(dir: string): string[] {
  const absolute = path.join(root, dir);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const relative = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(relative) : [relative];
  });
}

describe("links and licence", () => {
  test("visible links only point at public gtktsc repositories", () => {
    const repositories = new Set<string>();
    for (const file of ["app", "components", "lib", "messages", "README.md"]
      .flatMap((entry) => (entry.includes(".") ? [entry] : listFiles(entry)))
      .filter((file) => /\.(json|md|mjs|ts|tsx)$/.test(file))) {
      const source = fs.readFileSync(path.join(root, file), "utf8");
      for (const match of source.matchAll(/github\.com\/gtktsc\/([\w.-]+)/g)) {
        repositories.add(match[1].replace(/\.git$/, ""));
      }
    }

    expect(repositories.size).toBeGreaterThan(0);
    for (const repository of repositories) {
      expect(PUBLIC_REPOSITORIES, repository).toContain(repository);
    }
  });

  test("the footer licence and source point at this public repository", () => {
    expect(EXTERNAL_LINKS.websiteLicense).toBe(
      "https://github.com/gtktsc/simple-ascii-chart-website/blob/main/LICENSE",
    );
    expect(EXTERNAL_LINKS.websiteRepository).toBe(
      "https://github.com/gtktsc/simple-ascii-chart-website",
    );
    expect(EXTERNAL_LINKS.libraryRepository).toBe(
      "https://github.com/gtktsc/simple-ascii-chart",
    );
  });

  test("structured data links the library LICENSE on its default branch (master)", () => {
    expect(createSoftwareSourceCodeStructuredData().license).toBe(
      "https://github.com/gtktsc/simple-ascii-chart/blob/master/LICENSE",
    );
  });
});
