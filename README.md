# simple-ascii-chart website

Source code for the [`simple-ascii-chart`](https://www.npmjs.com/package/simple-ascii-chart)
website: the usage guide, versioned documentation, examples, playground, and
HTTP API. The site is a Next.js app written in TypeScript, built with
[pixxl](https://github.com/gtktsc/pixxl) components (`@pixxl-tools/components`),
and tested with Vitest and Testing Library.

- Live site: [https://simple-ascii-chart.gtktsc.com/](https://simple-ascii-chart.gtktsc.com/)
- Library repository: [https://github.com/gtktsc/ascii-chart](https://github.com/gtktsc/ascii-chart)
- CLI repository: [https://github.com/gtktsc/simple-ascii-chart-cli](https://github.com/gtktsc/simple-ascii-chart-cli)

## Local development

Requires Node.js 22.18 or later and Yarn 1.

```bash
yarn install
yarn docs:generate
yarn dev
```

Until `@pixxl-tools/*` 0.3.0 is published to npm, `package.json` installs it
from local tarballs in `../pixxl/.release` (a checkout of the pixxl repository
next to this one).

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
([`@pixxl-tools/docs-engine`](https://github.com/gtktsc/pixxl/tree/main/docs-engine):
declaration parsing, validation, output) and the `simple-ascii-chart` config
(`lib/apiDocsConfig.mjs`: surfaces, examples, option coverage). Older releases
are served from saved snapshots; see
[docs/versioned-documentation.md](./docs/versioned-documentation.md).

Commands:

```bash
yarn docs:generate   # regenerate app/generated/api-docs.ts
yarn docs:check      # fail if generated docs are stale
```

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
