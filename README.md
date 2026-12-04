# simple-ascii-chart website

Source code for the [`simple-ascii-chart`](https://www.npmjs.com/package/simple-ascii-chart)
website: the usage guide, versioned documentation, examples, playground, and
HTTP API. The site is a Next.js app written in TypeScript, built with
[pixxl](https://www.npmjs.com/package/@pixxl-tools/components) components (`@pixxl-tools/components`),
and tested with Vitest and Testing Library.

- Live site: [https://simple-ascii-chart.gtktsc.com/](https://simple-ascii-chart.gtktsc.com/)
- Library repository: [https://github.com/gtktsc/simple-ascii-chart](https://github.com/gtktsc/simple-ascii-chart)
- CLI repository: [https://github.com/gtktsc/simple-ascii-chart-cli](https://github.com/gtktsc/simple-ascii-chart-cli)

## Local development

Requires Node.js 22.18 or later and Yarn 1.

```bash
yarn install
yarn docs:generate
yarn dev
```

<!-- pixxl-local-install:start -->
Until `@pixxl-tools/*` 0.3.0 is published to npm, `package.json` installs it
from local tarballs in `../pixxl/.release` (a checkout of the pixxl repository
next to this one).
<!-- pixxl-local-install:end -->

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

## HTTP API

Endpoint: `https://simple-ascii-chart.gtktsc.com/api`

The endpoint renders charts with `plot` from the installed `simple-ascii-chart`
package.

### GET (query parameters)

- `input` (required): chart data as JSON, `[x, y]` points or an array of series
- `settings` (optional): `plot` settings as JSON

Example:

```bash
curl -G https://simple-ascii-chart.gtktsc.com/api \
  --data-urlencode 'input=[[1,2],[2,3],[3,4]]' \
  --data-urlencode 'settings={"width":50,"height":10}'
```

### POST (JSON body)

Body:

```json
{
  "input": [
    [1, 2],
    [2, 3],
    [3, 4]
  ],
  "settings": { "width": 50, "height": 10 }
}
```

Example:

```bash
curl -X POST https://simple-ascii-chart.gtktsc.com/api \
  -H 'content-type: application/json' \
  -d '{"input":[[1,2],[2,3],[3,4]],"settings":{"width":50,"height":10}}'
```

A successful request returns the chart as plain text. Errors return JSON:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": "Optional details"
  }
}
```

### Limits

Requests are checked against these limits before rendering. The constants live
in `lib/apiConstants.mjs` and are shared with the playground, which trims the
chart to fit instead of rejecting it.

| Limit | Value | Error |
| --- | --- | --- |
| Chart width (explicit or derived from the input) | 300 columns | 400 `CHART_TOO_WIDE` |
| Chart height (explicit, derived from the input or `aspectRatio`) | 150 rows | 400 `CHART_TOO_TALL` |
| Series | 20 | 400 `TOO_MANY_SERIES` |
| Points across all series | 10,000 | 400 `TOO_MANY_POINTS` |
| Axis tick count | 300 | 400 `TOO_MANY_TICKS` |
| GET query string | 8,192 characters | 400 `QUERY_TOO_LONG` |
| POST body | 256 KB | 413 `PAYLOAD_TOO_LARGE` |

Successful GET responses send
`Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`.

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
