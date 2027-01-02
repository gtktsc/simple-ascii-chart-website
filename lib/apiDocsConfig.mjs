/**
 * simple-ascii-chart configuration for the API reference generator engine.
 *
 * Declares which public types each documentation surface shows, the
 * executable examples and the options each one really uses, and where each
 * registry version reads its declarations from. Parsing, validation, and
 * output writing come from `@pixxl-tools/docs-engine`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import messages from "../messages/en.json" with { type: "json" };
import {
  ANSI_COLORS,
  ChartErrorCode,
  DEFAULT_SYMBOLS,
  candlestick,
  heatmap,
  histogram,
  plot,
  renderChart,
  sparkline,
} from "simple-ascii-chart";
import { buildApiDocs, readPackageTypeDefinitions } from "@pixxl-tools/docs-engine";
import {
  isHistoricalDocumentationVersion,
  LATEST_DOCUMENTATION_VERSION,
} from "./documentationVersions.mjs";

export const DOCUMENTED_PACKAGE_NAME = "simple-ascii-chart";
export const DOCUMENTED_TYPE_DEFINITIONS_PATH = "dist/index.d.ts";

const snapshotDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../docs/versions",
);

const PUBLIC_EXPORT_NAMES = [
  "ANSI_COLORS",
  "ANSI_RESET",
  "AXIS",
  "CHART",
  "EMPTY",
  "THRESHOLDS",
  "POINT",
  "LAYOUT",
  "DEFAULT_SYMBOLS",
  "ChartErrorCode",
  "ChartTypeError",
  "ChartRangeError",
];

const SURFACE_DEFINITIONS = [
  {
    id: "plot",
    signature: "plot(data: PlotCoordinates, settings?: Settings): string",
    groups: [
      "Settings",
      "Legend",
      "Threshold",
      "GraphPoint",
      "XAxis",
      "YAxis",
      "Coloring",
      "ChartValueLabels",
    ],
  },
  {
    id: "render-chart",
    signature: "renderChart<X extends ChartX>(spec: ChartSpec<X>): string",
    groups: [
      "ChartSpec",
      "ChartSeries",
      "ChartLegend",
      "ChartOverlayPoint",
      "ChartThreshold",
      "XAxis",
      "YAxis",
      "Coloring",
      "ChartValueLabels",
      "ChartSpanAnnotation",
      "ChartTextAnnotation",
      "ChartArrowAnnotation",
      "ChartErrorBarAnnotation",
    ],
  },
  {
    id: "candlestick",
    signature: "candlestick(spec: CandlestickSpec): string",
    groups: [
      "CandlestickSpec",
      "CandlestickStyle",
      "CandlestickMarkStyle",
      "CandlestickSymbols",
      "XAxis",
      "YAxis",
    ],
  },
  {
    id: "heatmap",
    signature: "heatmap(spec: HeatmapSpec): string",
    groups: [
      "HeatmapSpec",
      "HeatmapLevel",
      "HeatmapThreshold",
      "HeatmapSymbols",
    ],
  },
  {
    id: "sparkline",
    signature: "sparkline(values, options?: SparklineOptions): string",
    groups: ["SparklineOptions", "SparklineThreshold", "SparklineSymbols"],
  },
  {
    id: "histogram",
    signature: "histogram(values, options?: HistogramOptions): HistogramData",
    groups: ["HistogramOptions"],
  },
  {
    id: "renderers",
    signature: "type Renderer = 'ascii' | 'braille'",
    groups: [],
  },
  {
    id: "reference",
    signature: "import * as asciiChart from 'simple-ascii-chart'",
    groups: [
      "Symbols",
      "SparklineSymbols",
      "HeatmapSymbols",
      "CandlestickSymbols",
      "AnnotationSymbols",
      "ArrowHeadSymbols",
      "ErrorBarSymbols",
      "ColorContext",
      "FormatterHelpers",
      "LineFormatterArgs",
      "ValueLabelContext",
    ],
    references: [
      "GraphMode",
      "Interpolation",
      "Overflow",
      "Renderer",
      "ChartWidth",
      "LabelCollisionPolicy",
      "LegendPosition",
      "BarLayout",
      "XScale",
      "Color",
      "ChartX",
      "PlotCoordinates",
      "ChartDatum",
      "CandlestickDatum",
      "HeatmapValue",
      "HistogramData",
      "SparklineColor",
    ],
    exports: PUBLIC_EXPORT_NAMES,
  },
];

const HISTORICAL_SURFACE_DEFINITIONS = [
  {
    id: "plot",
    signature: "plot(coordinates: Coordinates, settings?: Settings): string",
    groups: ["Settings", "Legend", "Threshold", "GraphPoint"],
  },
  {
    id: "reference",
    signature: "import plot, * as asciiChart from 'simple-ascii-chart'",
    groups: ["Symbols", "FormatterHelpers", "LineFormatterArgs"],
    references: [
      "GraphMode",
      "Color",
      "Coordinates",
      "Point",
      "MaybePoint",
      "Colors",
    ],
    exports: ["AXIS", "CHART", "EMPTY", "THRESHOLDS", "POINT", "LAYOUT"],
  },
];

const plotInput = [
  [0, 2],
  [1, 5],
  [2, 3],
  [3, 8],
];

const exampleDefinitions = [
  {
    id: "plot-complete",
    surface: "plot",
    code: `plot([[0, 2], [1, 5], [2, 3], [3, 8]], {
  width: 30,
  height: 10,
  title: 'Requests',
  color: 'ansiCyan',
  interpolation: 'linear',
  xAxis: { ticks: 4, label: 'minute' },
  yAxis: { domain: [0, 10], label: 'requests' },
});`,
    render: () =>
      plot(plotInput, {
        width: 30,
        height: 10,
        title: "Requests",
        color: "ansiCyan",
        interpolation: "linear",
        xAxis: { ticks: 4, label: "minute" },
        yAxis: { domain: [0, 10], label: "requests" },
      }),
  },
  {
    id: "structured-complete",
    surface: "render-chart",
    code: `renderChart({
  width: 42,
  height: 10,
  series: [
    { id: 'latency', data: [['Mon', 42], ['Tue', 68], ['Wed', 51]] },
    { id: 'errors', data: [['Mon', 2], ['Tue', 7], ['Wed', 3]], yAxis: 'secondary' },
  ],
  xAxis: { scale: 'band' },
  secondaryYAxis: { domain: [0, 10] },
  annotations: [{ id: 'warning', type: 'span', axis: 'y', from: 60, to: 80 }],
  legend: { position: 'bottom', series: true },
});`,
    render: () =>
      renderChart({
        width: 42,
        height: 10,
        series: [
          {
            id: "latency",
            data: [
              ["Mon", 42],
              ["Tue", 68],
              ["Wed", 51],
            ],
          },
          {
            id: "errors",
            data: [
              ["Mon", 2],
              ["Tue", 7],
              ["Wed", 3],
            ],
            yAxis: "secondary",
          },
        ],
        xAxis: { scale: "band" },
        secondaryYAxis: { domain: [0, 10] },
        annotations: [
          { id: "warning", type: "span", axis: "y", from: 60, to: 80 },
        ],
        legend: { position: "bottom", series: true },
      }),
  },
  {
    id: "candlestick-complete",
    surface: "candlestick",
    code: `candlestick({
  width: 30,
  height: 10,
  data: [[0, 100, 112, 96, 108], [1, 108, 114, 102, 105]],
  style: {
    rising: { symbol: '+', color: 'ansiGreen' },
    falling: { symbol: 'x', color: 'ansiRed' },
  },
  thresholds: [{ id: 'target', y: 110, color: 'ansiCyan' }],
});`,
    render: () =>
      candlestick({
        width: 30,
        height: 10,
        data: [
          [0, 100, 112, 96, 108],
          [1, 108, 114, 102, 105],
        ],
        style: {
          rising: { symbol: "+", color: "ansiGreen" },
          falling: { symbol: "x", color: "ansiRed" },
        },
        thresholds: [{ id: "target", y: 110, color: "ansiCyan" }],
      }),
  },
  {
    id: "heatmap-levels",
    surface: "heatmap",
    code: `heatmap({
  columns: ['Linux', 'macOS', 'Windows'],
  rows: ${JSON.stringify(messages.generator.exampleData.nodeVersions)},
  data: [['pass', 'pass', 'fail'], ['pass', 'pending', 'pass']],
  levels: [
    { value: 'pass', symbol: '●', color: 'ansiGreen', label: 'Passed' },
    { value: 'pending', symbol: '○', color: 'ansiYellow', label: 'Pending' },
    { value: 'fail', symbol: '×', color: 'ansiRed', label: 'Failed' },
  ],
  legend: true,
});`,
    render: () =>
      heatmap({
        columns: ["Linux", "macOS", "Windows"],
        rows: messages.generator.exampleData.nodeVersions,
        data: [
          ["pass", "pass", "fail"],
          ["pass", "pending", "pass"],
        ],
        levels: [
          { value: "pass", symbol: "●", color: "ansiGreen", label: "Passed" },
          {
            value: "pending",
            symbol: "○",
            color: "ansiYellow",
            label: "Pending",
          },
          { value: "fail", symbol: "×", color: "ansiRed", label: "Failed" },
        ],
        legend: true,
      }),
  },
  {
    id: "heatmap-threshold",
    surface: "heatmap",
    code: `heatmap({
  data: [[42, 68, 83], [35, 79, null]],
  threshold: {
    value: 80,
    belowColor: 'ansiCyan',
    aboveColor: 'ansiBrightRed',
    belowSymbol: '·',
    aboveSymbol: '!',
  },
});`,
    render: () =>
      heatmap({
        data: [
          [42, 68, 83],
          [35, 79, null],
        ],
        threshold: {
          value: 80,
          belowColor: "ansiCyan",
          aboveColor: "ansiBrightRed",
          belowSymbol: "·",
          aboveSymbol: "!",
        },
      }),
  },
  {
    id: "sparkline-options",
    surface: "sparkline",
    code: `sparkline([1, 3, null, 2], {
  threshold: { value: 3, belowColor: 'ansiBlue', aboveColor: 'ansiRed' },
  symbols: { empty: '_' },
});`,
    render: () =>
      sparkline([1, 3, null, 2], {
        threshold: { value: 3, belowColor: "ansiBlue", aboveColor: "ansiRed" },
        symbols: { empty: "_" },
      }),
  },
  {
    id: "histogram-options",
    surface: "histogram",
    code: "histogram([1, 1, 2, 2, 2, 4], { binCount: 3 });",
    render: () =>
      JSON.stringify(histogram([1, 1, 2, 2, 2, 4], { binCount: 3 }), null, 2),
  },
  {
    id: "renderer-ascii",
    surface: "renderers",
    code: "plot(data, { renderer: 'ascii', width: 30, height: 8 });",
    render: () => plot(plotInput, { renderer: "ascii", width: 30, height: 8 }),
  },
  {
    id: "renderer-braille",
    surface: "renderers",
    code: "plot(data, { renderer: 'braille', width: 30, height: 8 });",
    render: () =>
      plot(plotInput, { renderer: "braille", width: 30, height: 8 }),
  },
  {
    id: "public-reference",
    surface: "reference",
    code: `console.log(DEFAULT_SYMBOLS.sparkline.levels);
console.log(Object.keys(ANSI_COLORS));
console.log(ChartErrorCode);`,
    render: () =>
      [
        DEFAULT_SYMBOLS.sparkline.levels.join(" "),
        Object.keys(ANSI_COLORS).join(", "),
        Object.values(ChartErrorCode).join("\n"),
      ].join("\n\n"),
  },
];

const historicalExampleDefinitions = (snapshotOutputs) => [
  {
    id: "plot-legacy-complete",
    surface: "plot",
    code: `plot([[0, 2], [1, 5], [2, 3], [3, 8]], {
  width: 30,
  height: 10,
  title: 'Requests',
  color: 'ansiCyan',
  xLabel: 'minute',
  yLabel: 'requests',
});`,
    output: snapshotOutputs["plot-legacy-complete"],
  },
  {
    id: "public-reference-legacy",
    surface: "reference",
    code: `console.log(Object.keys(AXIS));
console.log(Object.keys(CHART));
console.log(LAYOUT);`,
    output: snapshotOutputs["public-reference-legacy"],
  },
];

/**
 * The options each example really sets (each key appears in its `code`;
 * tests/api-docs-config.test.mjs checks it). Options no example uses are
 * documented with no example link (`requireOptionCoverage: false`).
 */
const optionCoverageByExample = {
  "plot-complete": [
    "Settings.width",
    "Settings.height",
    "Settings.title",
    "Settings.color",
    "Settings.interpolation",
    "Settings.xAxis",
    "Settings.yAxis",
    "XAxis.ticks",
    "XAxis.label",
    "YAxis.domain",
    "YAxis.label",
  ],
  "structured-complete": [
    "ChartSpec.width",
    "ChartSpec.height",
    "ChartSpec.series",
    "ChartSpec.xAxis",
    "ChartSpec.secondaryYAxis",
    "ChartSpec.annotations",
    "ChartSpec.legend",
    "ChartSeries.id",
    "ChartSeries.data",
    "ChartSeries.yAxis",
    "XAxis.scale",
    "YAxis.domain",
    "ChartLegend.position",
    "ChartLegend.series",
    "ChartSpanAnnotation.id",
    "ChartSpanAnnotation.type",
    "ChartSpanAnnotation.axis",
    "ChartSpanAnnotation.from",
    "ChartSpanAnnotation.to",
  ],
  "candlestick-complete": [
    "CandlestickSpec.width",
    "CandlestickSpec.height",
    "CandlestickSpec.data",
    "CandlestickSpec.style",
    "CandlestickSpec.thresholds",
    "CandlestickStyle.rising",
    "CandlestickStyle.falling",
    "CandlestickMarkStyle.symbol",
    "CandlestickMarkStyle.color",
  ],
  "heatmap-levels": [
    "HeatmapSpec.columns",
    "HeatmapSpec.rows",
    "HeatmapSpec.data",
    "HeatmapSpec.levels",
    "HeatmapSpec.legend",
    "HeatmapLevel.value",
    "HeatmapLevel.symbol",
    "HeatmapLevel.color",
    "HeatmapLevel.label",
  ],
  "heatmap-threshold": [
    "HeatmapSpec.data",
    "HeatmapSpec.threshold",
    "HeatmapThreshold.value",
    "HeatmapThreshold.belowColor",
    "HeatmapThreshold.aboveColor",
    "HeatmapThreshold.belowSymbol",
    "HeatmapThreshold.aboveSymbol",
  ],
  "sparkline-options": [
    "SparklineOptions.threshold",
    "SparklineOptions.symbols",
    "SparklineThreshold.value",
    "SparklineThreshold.belowColor",
    "SparklineThreshold.aboveColor",
    "SparklineSymbols.empty",
  ],
  "histogram-options": ["HistogramOptions.binCount"],
  "public-reference": ["SparklineSymbols.levels"],
};

/** Same rule as `optionCoverageByExample`, for the 5.4.0 snapshot. */
const historicalOptionCoverageByExample = {
  "plot-legacy-complete": [
    "Settings.width",
    "Settings.height",
    "Settings.title",
    "Settings.color",
    "Settings.xLabel",
    "Settings.yLabel",
  ],
};

function readSnapshotFile(version, fileName) {
  return fs.readFileSync(path.join(snapshotDirectory, version, fileName), "utf8");
}

/**
 * Latest versions read the installed package declarations; historical
 * versions read the immutable snapshot in `docs/versions/{version}`.
 */
export function readTypeDefinitions(version) {
  return isHistoricalDocumentationVersion(version)
    ? readSnapshotFile(version, "index.d.ts")
    : readPackageTypeDefinitions(
        DOCUMENTED_PACKAGE_NAME,
        DOCUMENTED_TYPE_DEFINITIONS_PATH,
      );
}

/**
 * The engine config of each historical version. 6.0.0 has the same public API
 * as the latest version, so it shares the surfaces and the option coverage.
 * Its example code and output come from the snapshot.
 */
const historicalApiDocsConfigs = {
  "6.0.0": () => ({
    coverage: optionCoverageByExample,
    examples: JSON.parse(readSnapshotFile("6.0.0", "api-examples.json")),
    surfaces: SURFACE_DEFINITIONS,
  }),
  "5.4.0": () => ({
    coverage: historicalOptionCoverageByExample,
    examples: historicalExampleDefinitions(
      JSON.parse(readSnapshotFile("5.4.0", "api-example-outputs.json")),
    ),
    surfaces: HISTORICAL_SURFACE_DEFINITIONS,
  }),
};

/**
 * Returns the engine config (`surfaces`, `examples`, `coverage`) for one
 * registry version. Historical snapshots replay recorded outputs instead of
 * executing the current runtime.
 */
export function getApiDocsConfig(version) {
  if (isHistoricalDocumentationVersion(version)) {
    return historicalApiDocsConfigs[version]();
  }

  return {
    coverage: optionCoverageByExample,
    examples: exampleDefinitions,
    surfaces: SURFACE_DEFINITIONS,
  };
}

export function generateApiDocs({
  version = LATEST_DOCUMENTATION_VERSION,
  dtsContent = readTypeDefinitions(version),
} = {}) {
  return buildApiDocs({
    dtsContent,
    ...getApiDocsConfig(version),
    requireOptionCoverage: false,
  });
}
