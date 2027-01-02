# Versioned documentation

Every released `simple-ascii-chart` version keeps its own documentation,
examples, and playground. The latest release is the default. A version picker
switches between releases, and a page never mixes the API or output of two
versions.

## Routes

Canonical routes:

- `/documentation/{version}`
- `/documentation/{version}/{surface}`
- `/examples/{version}`
- `/playground/{version}`

`/documentation`, `/examples`, and `/playground` redirect to the latest
version and keep the query string; `scripts/write-cloudflare-files.mjs` writes
these redirects to `out/_redirects`. URLs are shareable and version-specific.

## Files

- `lib/documentationVersions.mjs`: latest-version constant, the version
  registry (with each version's `kind`), validation, and route mapping.
- `@pixxl-tools/docs-engine` (dev dependency): library-agnostic generator
  engine (declaration parsing, validation, generated-module output).
- `lib/apiDocsConfig.mjs`: `simple-ascii-chart` surfaces, examples, option
  coverage, and per-version declaration sources.
- `app/generated/api-docs.ts`: generated, immutable documentation snapshots
  keyed by version.
- `app/examples/historicalExampleData.ts`: recorded examples of the historical
  versions.
- `lib/surfaceCopy.ts`: title and description of a guide in a given version.
- `app/documentation/[version]`: version overview.
- `app/documentation/[version]/[surface]`: one API surface of a version.
- `app/examples/[version]`: examples and output for a version.
- `app/playground/[version]`: playground for a version.
- `package.json`: the exact current dependency, plus an npm alias for each
  historical playground runtime.
- `components/LibraryVersionPicker.tsx`: site-wide version picker, built on
  pixxl's `VersionPicker`.
- `components/libraryVersionStore.ts`: version preference saved for the whole
  site.
- `components/SiteShell.tsx`: site header (navigation, version picker, theme
  switcher) and footer.

## Registry

```ts
type DocumentationVersion = {
  id: string;
  kind: "latest" | "historical";
  surfaces: readonly string[];
};
```

A `latest` version is generated from the installed package. A `historical`
version is read from the immutable snapshot in `docs/versions/{id}` and uses
the historical copy in `messages/en.json` where its pages differ. Version
`5.4.0` shows only its own public surface and output. Version `6.0.0` has the
same API as `6.1.0`, so it shares the surfaces and the option coverage, and its
snapshot keeps the example code and the output.

The registry currently holds `6.1.0` (`latest`), `6.0.0` and `5.4.0`
(`historical`). Version `6.0.1` changed no API and no output, so it has no pages
of its own.
The picker, canonical routes, sitemap, static parameters, and navigation links
all derive from it.

## Version picker

The picker sits beside the theme switcher in the header of every page (in the
menu on small screens).

- On documentation, example, and playground pages it opens the same page in the
  chosen version right away. A documentation page that the chosen version does
  not have falls back to that version's overview.
- Playground query parameters are kept when the version changes.
- Other pages keep their route; their version-aware links follow the saved
  choice.

## Rules

- Released snapshots are immutable, and version labels are exact.
- Examples for the current version run against the installed package.
- Old documentation and old playgrounds never run against a newer library
  runtime.
- Each playground version resolves to an exact dependency. Runtime aliases
  never use version ranges.
- Removing a documented version or changing a canonical version URL breaks
  shared links. Do either only on purpose.

## Adding a version

1. Update `LATEST_DOCUMENTATION_VERSION`, add the new release to
   `DOCUMENTATION_VERSIONS`, and mark the previous release `kind: "historical"`.
2. Add a description of the new release under `documentation.versions` in
   `messages/en.json`.
3. Save the declarations, example sources and outputs of the previous release
   in `docs/versions/{id}` while that release is still installed. Register them
   in `lib/apiDocsConfig.mjs` and `app/examples/historicalExampleData.ts`. When
   the API has changed, give the old version its own surfaces and coverage.
4. Add the previous release as an exact npm alias in `package.json` and
   register its package import in `lib/editablePlot.mjs`.
5. Run `yarn docs:generate` and every check below.

## Checks

```bash
yarn docs:generate   # generate current documentation
yarn docs:check      # verify generated snapshots
yarn test
yarn typecheck
yarn lint
yarn build
```

- Unit tests cover registry order, route generation, version and surface
  validation, runtime selection, and snapshot completeness.
- Component tests cover the picker and the version-specific pages.
- `yarn build` must generate every supported version route statically.
- Sitemap, metadata, tests, and generated-data checks must cover every version.
- In a browser, check version switching, anchors, focus, console output, and
  responsive layout.
