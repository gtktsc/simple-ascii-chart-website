# simple-ascii-chart website

Source code for the [`simple-ascii-chart`](https://www.npmjs.com/package/simple-ascii-chart)
website: the usage guide, versioned documentation, examples, and playground.
The site is a Next.js app written in TypeScript, built with
[pixxl](https://www.npmjs.com/package/@pixxl-tools/components) components (`@pixxl-tools/components`),
and tested with Vitest and Testing Library.

- Live site: [https://simple-ascii-chart.gtktsc.com/](https://simple-ascii-chart.gtktsc.com/)
- Library repository: [https://github.com/gtktsc/simple-ascii-chart](https://github.com/gtktsc/simple-ascii-chart)
- CLI repository: [https://github.com/gtktsc/simple-ascii-chart-cli](https://github.com/gtktsc/simple-ascii-chart-cli)

## Local development

Requires Node.js 26 or later and Yarn 1.

```bash
yarn install
yarn docs:generate
yarn dev
```

## Quality checks

```bash
yarn docs:check
yarn typecheck
yarn lint
yarn test
yarn build
```

CI runs the same checks on every push and pull request.

## Community

- [Contributing guide](./CONTRIBUTING.md)
- [Code of conduct](./CODE_OF_CONDUCT.md)

## Documentation generation

The pages under `/documentation` are generated from the installed
`simple-ascii-chart` package:

- public types and JSDoc comments from `dist/index.d.ts`
- examples that run against the installed package
- one page per public function, plus pages for the renderer backends and the
  shared reference

The generator has two parts: a library-agnostic engine
([`@pixxl-tools/docs-engine`](https://www.npmjs.com/package/@pixxl-tools/docs-engine):
declaration parsing, validation, output) and the `simple-ascii-chart` config
(`lib/apiDocsConfig.mjs`: surfaces, examples, option coverage). Older releases
are served from saved snapshots; see
[docs/versioned-documentation.md](./docs/versioned-documentation.md). Each
surface page renders the generated data with pixxl's `ApiSurfaceReference`
(signature, examples, exports, types and option groups with a section index).

Commands:

```bash
yarn docs:generate   # regenerate app/generated/api-docs.ts
yarn docs:check      # fail if generated docs are stale
```

The home-page demo (`public/about-demo-{light,dark}.webp`) is real `plot()`
output recorded at 2x as an animated WebP by `scripts/record-home-demo.mjs`.
It plays three times (4.5 s) and stops; visitors who prefer reduced motion get
the still first frame (`public/about-demo-{light,dark}-still.webp`) instead.
The script needs Playwright and `img2webp`/`cwebp` (libwebp), which are not
dependencies of this site; its header explains how to run it.

## Site chrome, headers and share image

- Header, footer, skip link and main landmark come from pixxl (`SiteHeader`
  with the app icon as `logo`, `FooterBar`, `AppMain`). The copyright year is
  read on the server in `app/layout.tsx`.
- The theme choice is stored under `pixxl-theme` in localStorage and in a
  cookie shared by every gtktsc.com site (`SITE_COOKIE_DOMAIN`); on localhost
  and preview hosts the cookie stays host-only.
- Security headers (CSP, HSTS, framing, referrer and permissions policies)
  are pixxl's house policy from `@pixxl-tools/components/security`, set in
  `next.config.mjs`. Only `/playground/*` adds `'unsafe-eval'`, inline styles
  and blob: workers for the Monaco editors.
- The share image (`/og/simple-ascii-chart.png`, 1200×630) is pixxl's
  `OgCard` rendered by `next/og` at build time
  (`app/og/simple-ascii-chart.png/route.ts`) with the library's bundled
  Geist font (`loadOgCardFonts` from `@pixxl-tools/components/og`).

## Playground limits

The playground trims shared and typed charts to the limits in
`CHART_LIMITS` (`lib/chartLimits.mjs`), so a link cannot make the tab render an
enormous chart: 300 columns, 150 rows, 20 series, 10,000 points in total and
300 ticks per axis.

## Deploy

`yarn build` writes a static export to `out/`, and `yarn deploy` puts it on
Cloudflare Workers as static files (`wrangler.jsonc`, no Worker script).
`yarn preview` serves `out/` in the local Cloudflare runtime.
`scripts/write-cloudflare-files.mjs` turns the headers of `next.config.mjs`
into `out/_headers` and makes `/documentation`, `/examples` and `/playground`
open the latest version (`out/_redirects`).

## Updating simple-ascii-chart

When `simple-ascii-chart` changes:

1. `yarn add simple-ascii-chart --upgrade`
2. `yarn docs:generate`
3. `yarn docs:check && yarn typecheck && yarn lint && yarn test && yarn build`
4. Commit and push

A new release also needs the version steps in
[docs/versioned-documentation.md](./docs/versioned-documentation.md#adding-a-version).

## License

MIT. See [LICENSE](./LICENSE).
