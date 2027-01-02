import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { test } from "vitest";
import { API_DOCS_BY_VERSION } from "../app/generated/api-docs.ts";
import { API_DOC_SURFACES } from "../lib/apiDocsConstants.mjs";
import {
  DOCUMENTED_PACKAGE_NAME,
  generateApiDocs,
  getApiDocsConfig,
  readTypeDefinitions,
} from "../lib/apiDocsConfig.mjs";
import {
  parsePublicTypeDefinitions,
  parsePublicValueDefinitions,
  readPackageTypeDefinitions,
  validateApiDocs,
} from "@pixxl-tools/docs-engine";
import {
  DOCUMENTATION_VERSIONS,
  LATEST_DOCUMENTATION_VERSION,
} from "../lib/documentationVersions.mjs";

const require = createRequire(import.meta.url);
const packageEntry = require.resolve("simple-ascii-chart");
const dtsContent = fs.readFileSync(
  path.join(path.dirname(packageEntry), "index.d.ts"),
  "utf8",
);
const legacyDtsContent = fs.readFileSync(
  path.resolve("docs/versions/5.4.0/index.d.ts"),
  "utf8",
);

test("every registry version regenerates its committed documentation snapshot", () => {
  DOCUMENTATION_VERSIONS.forEach(({ id }) => {
    assert.deepEqual(
      JSON.parse(JSON.stringify(generateApiDocs({ version: id }))),
      API_DOCS_BY_VERSION[id],
      id,
    );
  });
});

test("latest declarations come from the installed package and historical ones from snapshots", () => {
  assert.equal(readTypeDefinitions(LATEST_DOCUMENTATION_VERSION), dtsContent);
  assert.equal(
    readPackageTypeDefinitions(DOCUMENTED_PACKAGE_NAME),
    dtsContent,
  );
  assert.equal(readTypeDefinitions("5.4.0"), legacyDtsContent);
  assert.deepEqual(
    getApiDocsConfig("5.4.0").surfaces.map(({ id }) => id),
    ["plot", "reference"],
  );
  ["6.0.0", LATEST_DOCUMENTATION_VERSION].forEach((version) => {
    assert.deepEqual(
      getApiDocsConfig(version).surfaces.map(({ id }) => id),
      API_DOC_SURFACES,
    );
  });
});

test("generateApiDocs covers every task-first documentation surface", () => {
  const docs = generateApiDocs({ dtsContent });

  assert.deepEqual(
    docs.map(({ id }) => id),
    API_DOC_SURFACES,
  );
  assert.deepEqual(
    docs.slice(0, 6).map(({ id }) => id),
    [
      "plot",
      "render-chart",
      "candlestick",
      "heatmap",
      "sparkline",
      "histogram",
    ],
  );
});

test("6.0.0 snapshot keeps its own terminal output", () => {
  const outputOf = (version) =>
    generateApiDocs({ version }).find(({ id }) => id === "plot").examples[0]
      .output;

  assert.ok(outputOf("6.0.0").length > 0);
  assert.notEqual(outputOf("6.0.0"), outputOf(LATEST_DOCUMENTATION_VERSION));
});

test("5.4.0 snapshot preserves its smaller historical API", () => {
  const docs = generateApiDocs({
    dtsContent: legacyDtsContent,
    version: "5.4.0",
  });

  assert.deepEqual(
    docs.map(({ id }) => id),
    ["plot", "reference"],
  );
  const settings = docs
    .find(({ id }) => id === "plot")
    .optionGroups.find(({ name }) => name === "Settings");
  assert.equal(settings.options.length, 24);
  assert.equal(settings.options.some(({ key }) => key === "renderer"), false);
  assert.match(docs[0].examples[0].output, /Requests/);
});

test("every configurable property has declaration copy; examples link only the options they set", () => {
  const docs = generateApiDocs({ dtsContent });

  docs.forEach((surface) => {
    if (surface.optionGroups.length > 0) assert.ok(surface.examples.length > 0);
    surface.optionGroups.forEach((group) => {
      assert.ok(group.description.length > 0, group.name);
      assert.ok(group.options.length > 0, group.name);
      group.options.forEach((option) => {
        assert.ok(option.key.length > 0, group.name);
        assert.ok(
          option.typeSignature.length > 0,
          `${group.name}.${option.key}`,
        );
        assert.ok(option.description.length > 0, `${group.name}.${option.key}`);
        // An example is linked only when its code really sets the option.
        option.exampleIds.forEach((id) => {
          const example = surface.examples.find((candidate) => candidate.id === id);
          assert.match(example.code, new RegExp(`\\b${option.key}\\b`), `${group.name}.${option.key} in ${id}`);
        });
      });
    });
    surface.examples.forEach((example) => {
      assert.ok(example.code.length > 0, example.id);
      assert.ok(example.output.length > 0, example.id);
      assert.doesNotMatch(example.output, /\u001b\[[0-9;]*m/);
    });
  });
});

test("coverage validation rejects unknown and missing option paths", () => {
  const withUnknown = structuredClone(generateApiDocs({ dtsContent }));
  withUnknown[0].examples[0].covers.push("Settings.notPublic");
  assert.throws(
    () => validateApiDocs(withUnknown, API_DOC_SURFACES),
    /Unknown executable example coverage path/,
  );

  const withMissing = structuredClone(generateApiDocs({ dtsContent }));
  withMissing[0].examples[0].covers = withMissing[0].examples[0].covers.filter(
    (path) => path !== "Settings.width",
  );
  assert.throws(
    () => validateApiDocs(withMissing, API_DOC_SURFACES),
    /Settings.width/,
  );
});

test("options no example sets get no example link", () => {
  for (const { id: version } of DOCUMENTATION_VERSIONS) {
    const surfaces = generateApiDocs({ version });
    const options = surfaces.flatMap(({ optionGroups }) =>
      optionGroups.flatMap(({ name, options: groupOptions }) =>
        groupOptions.map((option) => [`${name}.${option.key}`, option.exampleIds]),
      ),
    );
    const linked = Object.fromEntries(options);

    // Covered by the example's own settings...
    assert.ok(linked["Settings.width"].length > 0, version);
    assert.ok(linked["Settings.title"].length > 0, version);
    // ...and nothing for options it does not use.
    assert.deepEqual(linked["Settings.yRange"], [], version);
    assert.deepEqual(linked["Settings.thresholds"], [], version);
    assert.ok(options.some(([, ids]) => ids.length === 0), version);
  }
});

test("every coverage path names an option its example's code sets", () => {
  for (const { id: version } of DOCUMENTATION_VERSIONS) {
    const { coverage, examples } = getApiDocsConfig(version);
    for (const [id, paths] of Object.entries(coverage)) {
      const example = examples.find((candidate) => candidate.id === id);
      assert.ok(example, `${version} ${id}`);
      for (const coveredPath of paths) {
        const key = coveredPath.split(".")[1];
        assert.match(example.code, new RegExp(`\\b${key}\\b`), `${version} ${id} ${coveredPath}`);
      }
    }
  }
});

test("AST parsing exposes required, optional, nested, and union properties", () => {
  const definitions = parsePublicTypeDefinitions(dtsContent);

  const settings = new Map(
    definitions.Settings.options.map((option) => [option.key, option]),
  );
  const heatmap = new Map(
    definitions.HeatmapSpec.options.map((option) => [option.key, option]),
  );
  const sparkline = new Map(
    definitions.SparklineOptions.options.map((option) => [option.key, option]),
  );

  assert.equal(settings.get("width").required, false);
  assert.match(settings.get("width").description, /terminal columns/);
  assert.equal(heatmap.get("data").required, true);
  assert.match(heatmap.get("threshold").description, /Binary visual mapping/);
  assert.deepEqual([...sparkline.keys()].sort(), [
    "color",
    "symbols",
    "threshold",
  ]);
});

test("nested symbol, annotation, callback, and helper surfaces stay documented", () => {
  const docs = generateApiDocs({ dtsContent });
  const groups = new Map(
    docs.flatMap((surface) =>
      surface.optionGroups.map((group) => [group.name, group]),
    ),
  );

  [
    "AnnotationSymbols",
    "ArrowHeadSymbols",
    "ErrorBarSymbols",
    "CandlestickSymbols",
    "HeatmapSymbols",
    "SparklineSymbols",
    "ColorContext",
    "FormatterHelpers",
    "LineFormatterArgs",
    "ValueLabelContext",
    "HistogramOptions",
  ].forEach((name) => assert.ok(groups.has(name), name));

  assert.deepEqual(
    groups.get("HistogramOptions").options.map(({ key }) => key),
    ["binCount"],
  );
  assert.deepEqual(
    groups.get("ArrowHeadSymbols").options.map(({ key }) => key),
    [
      "left",
      "right",
      "up",
      "down",
      "upLeft",
      "upRight",
      "downLeft",
      "downRight",
    ],
  );
});

test("closed variants expose their complete declaration signatures", () => {
  const reference = generateApiDocs({ dtsContent }).find(
    ({ id }) => id === "reference",
  );
  const types = new Map(
    reference.typeReferences.map((type) => [type.name, type.signature]),
  );

  assert.match(types.get("Renderer"), /'ascii' \| 'braille'/);
  assert.match(types.get("GraphMode"), /'horizontalBar'/);
  assert.match(types.get("BarLayout"), /'normalized'/);
  assert.match(types.get("LabelCollisionPolicy"), /'truncate'/);
  assert.match(types.get("Color"), /BrightWhite/);
});

test("shared reference documents constants and stable error contracts", () => {
  const values = parsePublicValueDefinitions(dtsContent);
  const reference = generateApiDocs({ dtsContent }).find(
    ({ id }) => id === "reference",
  );

  [
    "ANSI_COLORS",
    "DEFAULT_SYMBOLS",
    "ChartErrorCode",
    "ChartTypeError",
    "ChartRangeError",
  ].forEach((name) => {
    assert.ok(values[name].description.length > 0, name);
    assert.ok(
      reference.exports.some((exportDoc) => exportDoc.name === name),
      name,
    );
  });
});

test("generator fails closed when required public declaration types are missing", () => {
  assert.throws(
    () => generateApiDocs({ dtsContent: "/** Empty. */ type Empty = {};" }),
    /Missing public type definition: Settings/,
  );
});
