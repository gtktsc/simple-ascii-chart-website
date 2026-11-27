import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  buildApiDocs,
  findPackageRoot,
  parsePublicTypeDefinitions,
  parsePublicValueDefinitions,
  readPackageTypeDefinitions,
  renderApiDocsModule,
  sanitizeOutput,
  syncGeneratedFile,
  validateApiDocs,
} from "../lib/apiDocsEngine.mjs";

test("coverage validation fails closed for malformed documentation records", () => {
  const createSurface = () => ({
    examples: [
      {
        code: "render()",
        covers: ["Group.value"],
        id: "example",
        output: "chart",
      },
    ],
    exports: [
      { description: "Public value.", name: "VALUE", signature: "VALUE: 1" },
    ],
    id: "surface",
    optionGroups: [
      {
        description: "Group options.",
        name: "Group",
        options: [
          {
            description: "Option value.",
            exampleIds: ["example"],
            key: "value",
          },
        ],
      },
    ],
  });
  const expectFailure = (mutate, pattern, expected = ["surface"]) => {
    const surfaces = [createSurface()];
    mutate(surfaces);
    assert.throws(() => validateApiDocs(surfaces, expected), pattern);
  };

  expectFailure(
    (surfaces) => surfaces.push(structuredClone(surfaces[0])),
    /Duplicate API documentation surface ID/,
    ["surface", "surface"],
  );
  expectFailure(() => {}, /surfaces are incomplete/, ["other"]);
  expectFailure(
    ([surface]) => surface.examples.push(structuredClone(surface.examples[0])),
    /Duplicate example ID/,
  );
  expectFailure(
    ([surface]) =>
      surface.optionGroups.push({
        ...structuredClone(surface.optionGroups[0]),
        name: "group",
      }),
    /Duplicate documentation anchor/,
  );
  expectFailure(
    ([surface]) => {
      surface.optionGroups[0].description = "";
    },
    /Missing description for Group/,
  );
  expectFailure(
    ([surface]) => {
      surface.optionGroups[0].options = [];
      surface.examples[0].covers = [];
    },
    /Missing options for Group/,
  );
  expectFailure(
    ([surface]) => {
      surface.optionGroups[0].options[0].description = "";
    },
    /Missing description for Group.value/,
  );
  expectFailure(
    ([surface]) => {
      surface.optionGroups[0].options[0].exampleIds = [];
    },
    /Missing executable example coverage for Group.value/,
  );
  expectFailure(
    ([surface]) => {
      surface.examples[0].code = "";
    },
    /Incomplete executable example/,
  );
  expectFailure(
    ([surface]) => {
      surface.exports[0].description = "";
    },
    /Missing description or signature for public export/,
  );
});

test("parser reads JSDoc and property optionality without README conventions", () => {
  const definitions = parsePublicTypeDefinitions(`
/** Example configuration. */
type Example = {
  /** Required value. */
  value: number;
  /** Optional label. */
  label?: string;
};
`);

  assert.equal(definitions.Example.description, "Example configuration.");
  assert.deepEqual(
    definitions.Example.options.map(({ key, required }) => ({ key, required })),
    [
      { key: "value", required: true },
      { key: "label", required: false },
    ],
  );
});

test("type parser resolves wrappers, intersections, omissions, and cycles", () => {
  const definitions = parsePublicTypeDefinitions(`
type Base = {
  /** Text value. */
  value: string;
  /** Removable value. */
  shared: string;
  /** Untyped marker. */
  marker?;
};
type Alternate = {
  /** Numeric value. */
  value?: number;
};
type Wrapped = Readonly<(Base & Partial<Alternate>)>;
type Trimmed = Omit<Base, "shared">;
type Recursive = Recursive;
type UnknownReference = Missing;
type Primitive = string;
type BarePartial = Partial;
type BareOmit = Omit<Base>;
`);

  assert.equal(
    definitions.Wrapped.options.find(({ key }) => key === "value")
      .typeSignature,
    "string | number",
  );
  assert.equal(
    definitions.Wrapped.options.find(({ key }) => key === "value").required,
    false,
  );
  assert.equal(
    definitions.Wrapped.options.find(({ key }) => key === "marker")
      .typeSignature,
    "unknown",
  );
  assert.deepEqual(
    definitions.Trimmed.options.map(({ key }) => key),
    ["value", "marker"],
  );
  assert.deepEqual(definitions.Recursive.options, []);
  assert.deepEqual(definitions.UnknownReference.options, []);
  assert.deepEqual(definitions.Primitive.options, []);
  assert.deepEqual(definitions.BarePartial.options, []);
  assert.deepEqual(
    definitions.BareOmit.options.map(({ key }) => key),
    ["value", "shared", "marker"],
  );
});

test("value parser follows public export aliases", () => {
  const values = parsePublicValueDefinitions(`
/** Internal catalog. */
declare const INTERNAL_CODES: {
  readonly INVALID_VALUE: "INVALID_VALUE";
};
/** Internal error. */
declare class InternalError extends Error {}
export { INTERNAL_CODES as PublicCodes, InternalError as PublicError };
export { INTERNAL_CODES, MISSING as MissingCodes };
export * from "./other";
`);

  assert.equal(values.PublicCodes.name, "PublicCodes");
  assert.equal(values.PublicCodes.description, "Internal catalog.");
  assert.match(values.PublicCodes.signature, /^PublicCodes:/);
  assert.equal(values.PublicError.description, "Internal error.");
  assert.match(values.PublicError.signature, /^declare class PublicError/);
});

test("validation defaults to the supplied surface order", () => {
  assert.doesNotThrow(() =>
    validateApiDocs([
      { examples: [], exports: [], id: "first", optionGroups: [] },
      { examples: [], exports: [], id: "second", optionGroups: [] },
    ]),
  );
});

test("member parsing reads quoted, numeric, method, and linked JSDoc members", () => {
  const definitions = parsePublicTypeDefinitions(`
/** Uses {@link Other}, {@linkcode Other.value | its value}, and {@link https://example.com docs}. */
type Members = {
  /** Quoted key. */
  "quoted-key": string;
  /** Numeric key. */
  0: boolean;
  /** Method member. */
  format<T>(value: T, digits?: number): string;
  /** Untyped method. */
  reset();
};
`);

  assert.equal(
    definitions.Members.description,
    "Uses `Other`, its value, and https://example.com docs.",
  );
  assert.deepEqual(
    definitions.Members.options.map(({ key, required, typeSignature }) => ({
      key,
      required,
      typeSignature,
    })),
    [
      { key: "quoted-key", required: true, typeSignature: "string" },
      { key: "0", required: true, typeSignature: "boolean" },
      {
        key: "format",
        required: true,
        typeSignature: "<T>(value: T, digits?: number) => string",
      },
      { key: "reset", required: true, typeSignature: "() => unknown" },
    ],
  );
});

test("interface parsing reads members, inheritance, overrides, and cycles", () => {
  const definitions = parsePublicTypeDefinitions(`
type Shared = {
  /** Shared identifier. */
  id: string;
  /** Hidden by Omit. */
  secret: string;
};
/** Base report options. */
interface BaseOptions {
  /** Base label. */
  label: string;
  /** Base width. */
  width?: number;
}
/** Report options. */
export interface ReportOptions extends BaseOptions, Omit<Shared, "secret"> {
  /** Overridden width. */
  width: number;
  /** Writes one line. */
  write(line: string): void;
}
/** Alias over an interface. */
type ReportAlias = Partial<ReportOptions>;
/** Self-referencing interface. */
interface Loop extends Loop {
  /** Own value. */
  value: number;
}
`);

  assert.equal(definitions.ReportOptions.description, "Report options.");
  assert.match(
    definitions.ReportOptions.signature,
    /^BaseOptions & Omit<Shared, "secret"> & \{\n  \/\*\* Overridden width\. \*\/\n  width: number;/,
  );
  assert.deepEqual(
    definitions.ReportOptions.options.map(({ description, key, required }) => ({
      description,
      key,
      required,
    })),
    [
      { description: "Overridden width.", key: "width", required: true },
      { description: "Writes one line.", key: "write", required: true },
      { description: "Base label.", key: "label", required: true },
      { description: "Shared identifier.", key: "id", required: true },
    ],
  );
  assert.deepEqual(
    definitions.ReportAlias.options.map(({ key }) => key),
    ["width", "write", "label", "id"],
  );
  assert.equal(definitions.BaseOptions.signature.startsWith("{"), true);
  assert.deepEqual(
    definitions.Loop.options.map(({ key }) => key),
    ["value"],
  );
});

test("function parsing reads declared, exported, overloaded, and aliased functions", () => {
  const values = parsePublicValueDefinitions(`
/** Renders one report. */
declare function renderReport(result: RunResult, options?: ReportOptions): string;
/** Compares two runs. */
export declare function compare(a: RunResult, b: RunResult): Comparison;
export declare function compare(a: RunResult, b: RunResult, options: CompareOptions): Comparison;
declare function parse$(input: string): RunResult;
/** Parses serialized results. */
declare function parse$(input: Buffer): RunResult;
export { renderReport as render, parse$ as parseResult };
`);

  assert.deepEqual(values.renderReport, {
    description: "Renders one report.",
    name: "renderReport",
    signature:
      "function renderReport(result: RunResult, options?: ReportOptions): string",
  });
  assert.equal(values.compare.description, "Compares two runs.");
  assert.equal(
    values.compare.signature,
    [
      "function compare(a: RunResult, b: RunResult): Comparison",
      "function compare(a: RunResult, b: RunResult, options: CompareOptions): Comparison",
    ].join("\n"),
  );
  assert.equal(
    values.render.signature,
    "function render(result: RunResult, options?: ReportOptions): string",
  );
  assert.equal(values.parseResult.description, "Parses serialized results.");
  assert.equal(
    values.parseResult.signature,
    [
      "function parseResult(input: string): RunResult",
      "function parseResult(input: Buffer): RunResult",
    ].join("\n"),
  );
});

test("several declaration files resolve references across files", () => {
  const definitions = parsePublicTypeDefinitions([
    `/** Shared options. */
interface CommonOptions {
  /** Delimiter character. */
  delimiter?: string;
}`,
    `import { CommonOptions } from "./index.js";
/** Conversion options. */
type ConvertOptions = CommonOptions & {
  /** Output format. */
  format: "json" | "csv";
};`,
  ]);

  assert.deepEqual(
    definitions.ConvertOptions.options.map(({ key }) => key),
    ["delimiter", "format"],
  );
});

const libraryDeclarations = `
/** Report options. */
interface ReportOptions {
  /** Columns to render. */
  width?: number;
}
/** Report layout. */
type Layout = "full" | "summary";
/** Report summary. */
type Summary = {
  /** Total runs. */
  runs: number;
};
type Undocumented = string;
/** Renders one report. */
declare function renderReport(options?: ReportOptions): string;
declare function undocumented(): void;
`;
const createConfig = (overrides = {}) => ({
  coverage: { "report-basic": ["ReportOptions.width"] },
  dtsContent: libraryDeclarations,
  examples: [
    {
      code: "renderReport({ width: 20 })",
      id: "report-basic",
      render: () => "\u001b[31mreport\u001b[0m",
      surface: "reports",
    },
    {
      code: "renderReport()",
      id: "report-recorded",
      output: "recorded",
      surface: "reports",
    },
  ],
  surfaces: [
    {
      exports: ["renderReport"],
      groups: ["ReportOptions"],
      id: "reports",
      references: ["Layout", "Summary"],
      signature: "renderReport(options?: ReportOptions): string",
    },
  ],
  ...overrides,
});

test("buildApiDocs assembles option groups, references, examples, and exports from config", () => {
  const [surface] = buildApiDocs(createConfig());

  assert.deepEqual(Object.keys(surface), [
    "id",
    "signature",
    "groups",
    "optionGroups",
    "typeReferences",
    "examples",
    "exports",
  ]);
  assert.deepEqual(surface.optionGroups[0].options[0].exampleIds, [
    "report-basic",
  ]);
  assert.deepEqual(surface.typeReferences[0].options, []);
  assert.deepEqual(
    surface.typeReferences[1].options.map(({ exampleIds, key }) => ({
      exampleIds,
      key,
    })),
    [{ exampleIds: [], key: "runs" }],
  );
  assert.deepEqual(
    surface.examples.map(({ covers, id, output }) => ({ covers, id, output })),
    [
      { covers: ["ReportOptions.width"], id: "report-basic", output: "report" },
      { covers: [], id: "report-recorded", output: "recorded" },
    ],
  );
  assert.equal(surface.exports[0].name, "renderReport");
});

test("buildApiDocs fails closed for missing types, undocumented references, and missing exports", () => {
  const [surface] = createConfig().surfaces;

  assert.throws(
    () =>
      buildApiDocs(
        createConfig({ surfaces: [{ ...surface, references: ["Missing"] }] }),
      ),
    /Missing public type definition: Missing/,
  );
  assert.throws(
    () =>
      buildApiDocs(
        createConfig({ surfaces: [{ ...surface, references: ["Undocumented"] }] }),
      ),
    /Missing description for Undocumented/,
  );
  assert.throws(
    () =>
      buildApiDocs(
        createConfig({ surfaces: [{ ...surface, exports: ["notExported"] }] }),
      ),
    /Missing public export declaration: notExported/,
  );
  assert.throws(
    () =>
      buildApiDocs(
        createConfig({ surfaces: [{ ...surface, exports: ["undocumented"] }] }),
      ),
    /Missing description or signature for public export: undocumented/,
  );
});

test("sanitizeOutput strips ANSI color sequences", () => {
  assert.equal(sanitizeOutput("\u001b[1;32mok\u001b[0m"), "ok");
});

test("package declarations resolve through node_modules", () => {
  assert.equal(
    JSON.parse(readPackageTypeDefinitions("vitest", "package.json")).name,
    "vitest",
  );
  assert.equal(
    findPackageRoot("vitest"),
    path.resolve("node_modules/vitest"),
  );
  assert.throws(
    () => findPackageRoot("missing-docs-package", os.tmpdir()),
    /Unable to locate the missing-docs-package package root\./,
  );
});

test("generated module rendering and syncing report write, current, stale, and missing states", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "api-docs-engine-"));
  const outputPath = path.join(directory, "nested", "api-docs.ts");
  const content = renderApiDocsModule(
    { "1.0.0": [] },
    { generatorScript: "scripts/generate-api-docs.mjs" },
  );

  try {
    assert.match(content, /^\/\* eslint-disable \*\/\n/);
    assert.match(content, /Generated by scripts\/generate-api-docs\.mjs/);
    assert.match(
      renderApiDocsModule({}),
      /Generated by scripts\/generate-settings-docs\.mjs/,
    );
    assert.match(
      content,
      /export const API_DOCS_BY_VERSION: Record<string, GeneratedApiSurface\[\]> = \{\n  "1\.0\.0": \[\]\n\};\n$/,
    );

    assert.deepEqual(
      syncGeneratedFile({ check: true, content, outputPath }),
      {
        message: `Missing generated docs file: ${outputPath}`,
        ok: false,
      },
    );
    assert.deepEqual(syncGeneratedFile({ content, outputPath }), {
      message: `Generated API docs: ${outputPath}`,
      ok: true,
    });
    assert.equal(fs.readFileSync(outputPath, "utf8"), content);
    assert.deepEqual(syncGeneratedFile({ check: true, content, outputPath }), {
      message: "Generated docs are up to date.",
      ok: true,
    });
    assert.deepEqual(
      syncGeneratedFile({ check: true, content: `${content}\n`, outputPath }),
      {
        message: "Generated docs are out of date. Run: yarn docs:generate",
        ok: false,
      },
    );
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
});
