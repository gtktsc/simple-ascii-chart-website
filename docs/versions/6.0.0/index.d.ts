//#region src/types/rendering.d.ts
/** Rendering primitive used for a series. */
type GraphMode = 'line' | 'point' | 'bar' | 'horizontalBar';
/** Line-segment interpolation policy. */
type Interpolation = 'step' | 'linear';
/** Behavior for line geometry outside an explicit domain. */
type Overflow = 'clip' | 'discard';
/** Plot-cell renderer backend. */
type Renderer = 'ascii' | 'braille';
/** Fixed plot width or the active terminal width. */
type ChartWidth = number | 'auto';
/** Resolution policy for X-axis labels that do not fit. */
type LabelCollisionPolicy = 'hide' | 'truncate' | 'wrap' | 'error';
/** Legend placement. `auto` chooses right or bottom from available width. */
type LegendPosition = 'left' | 'right' | 'top' | 'bottom' | 'auto';
//#endregion
//#region src/types/colors.d.ts
/** One of the 16 supported ANSI foreground colors. */
type Color = `ansi${'Red' | 'Green' | 'Black' | 'Yellow' | 'Blue' | 'Magenta' | 'Cyan' | 'White' | 'BrightBlack' | 'BrightRed' | 'BrightGreen' | 'BrightYellow' | 'BrightBlue' | 'BrightMagenta' | 'BrightCyan' | 'BrightWhite'}`;
/** Data and plot coordinates supplied to conditional color callbacks. */
type ColorContext = {
  /** Zero-based source-series index. */
  series: number;
  /** Rendering mode used by the occupied cell. */
  mode: GraphMode;
  /** Numeric data-space X coordinate. */
  x: number;
  /** Numeric data-space Y coordinate. */
  y: number;
  /** Zero-based plot-column coordinate. */
  plotX: number;
  /** Zero-based plot-row coordinate. */
  plotY: number;
};
/** Dynamic per-cell series-color strategy. */
type Coloring = {
  /** Selects callback-based colors. */
  type: 'conditional';
  /** Returns a color or `undefined` to use the static series fallback. */
  getColor: (context: ColorContext) => Color | undefined;
} | {
  /** Selects equal-band palette coloring. */
  type: 'gradient';
  /** Data-space axis used to select a palette band. */
  by: 'x' | 'y';
  /** Nonempty ordered ANSI color palette. */
  colors: readonly Color[];
  /** Optional finite palette extent. Defaults to the resolved chart domain. */
  domain?: readonly [number, number];
};
//#endregion
//#region src/types/geometry.d.ts
/**
 * Represents point.
 */
type Point = [x: number, y: number];
/**
 * Represents maybe point.
 */
type MaybePoint = Point | undefined | [number | undefined, number | undefined];
/**
 * Represents single line.
 */
type SingleLine = Point[];
/**
 * Represents multi line.
 */
type MultiLine = SingleLine[];
/**
 * Represents coordinates.
 */
type Coordinates = SingleLine | MultiLine;
/**
 * Represents graph.
 */
type Graph = string[][];
//#endregion
//#region src/types/formatting.d.ts
/** Source and plot coordinates supplied to custom line formatters. */
type LineFormatterArgs = {
  /** Numeric data-space X coordinate. */
  x: number;
  /** Numeric data-space Y coordinate. */
  y: number;
  /** Zero-based plot-column coordinate. */
  plotX: number;
  /** Zero-based plot-row coordinate. */
  plotY: number;
  /** Complete source series. */
  input: SingleLine;
  /** Zero-based datum index in the source series. */
  index: number;
  /** Resolved minimum Y value. */
  minY: number;
  /** Resolved minimum X value. */
  minX: number;
  /** Expanded numeric X coordinates used by the renderer. */
  expansionX: number[];
  /** Expanded numeric Y coordinates used by the renderer. */
  expansionY: number[];
  /** Converts data coordinates into plot coordinates. */
  toPlotCoordinates: (x: number, y: number) => Point;
};
/** One custom glyph positioned in plot coordinates. */
type CustomSymbol = {
  /** Zero-based plot-column coordinate. */
  x: number;
  /** Zero-based plot-row coordinate. */
  y: number;
  /** One-column display glyph. */
  symbol: string;
};
/** Resolved axis context supplied to numeric formatters. */
type FormatterHelpers = {
  /** Axis currently being formatted. */
  axis: 'x' | 'y';
  /** Resolved numeric X extent. */
  xRange: number[];
  /** Resolved numeric Y extent. */
  yRange: number[];
};
/** Formats one numeric axis value for terminal output. */
type Formatter = (value: number, helpers: FormatterHelpers) => number | string;
//#endregion
//#region src/types/axes.d.ts
/** Native X-axis value accepted by structured charts. */
type ChartX = string | number | Date;
/** Formats one native axis value for terminal output. */
type AxisFormatter<Value extends ChartX> = (value: Value, helpers: FormatterHelpers) => number | string;
/** X-axis scale selected explicitly or inferred from data. */
type XScale = 'linear' | 'band' | 'time';
/** Ordered categories for band scales or a two-value extent for continuous scales. */
type XAxisDomain<X extends ChartX> = [X] extends [string] ? readonly X[] : readonly [X, X];
/** Structured X-axis configuration. */
type XAxis<X extends ChartX = number> = {
  /** Scale kind. Defaults to the kind inferred from X values. */
  scale?: XScale;
  /** Explicit category order or continuous scale extent. */
  domain?: XAxisDomain<X>;
  /** Exact native tick values or an exact tick count of at least two. */
  ticks?: number | readonly X[];
  /** Axis label rendered outside tick labels. */
  label?: string;
  /** Formatter called with native X values. */
  formatter?: AxisFormatter<X>;
  /** Hides the axis line, ticks, labels, and axis label. */
  hidden?: boolean;
  /** Hides tick markers and labels while retaining the axis line. */
  hideTicks?: boolean;
  /** Handling for labels that do not fit the available width. */
  labelCollision?: LabelCollisionPolicy;
  /** ANSI color applied to the axis line, ticks, tick labels, and label. */
  color?: Color;
};
/** Numeric Y-axis configuration. */
type YAxis = {
  /** Explicit numeric extent as `[minimum, maximum]`. */
  domain?: readonly [number, number];
  /** Exact numeric tick values or an exact tick count of at least two. */
  ticks?: number | readonly number[];
  /** Axis label rendered outside tick labels. */
  label?: string;
  /** Formatter called for each numeric Y-axis tick. */
  formatter?: Formatter;
  /** Hides the axis line, ticks, labels, and axis label. */
  hidden?: boolean;
  /** Hides tick markers and labels while retaining the axis line. */
  hideTicks?: boolean;
  /** Reserves enough width for complete Y-axis tick labels. */
  showTickLabel?: boolean;
  /** ANSI color applied to the axis line, ticks, tick labels, and label. */
  color?: Color;
};
/** Compatibility alias for a numeric chart axis. */
type ChartAxis = YAxis;
//#endregion
//#region src/types/bars.d.ts
/** Multi-series bar arrangement. */
type BarLayout = 'overlap' | 'grouped' | 'stacked' | 'normalized';
/** Source metadata supplied to bar value-label formatters. */
type ValueLabelContext<X extends ChartX = number> = Readonly<{
  /** Zero-based source-series index. */
  seriesIndex: number;
  /** Structured-series identifier when available. */
  seriesId?: string;
  /** Structured-series or legend name when available. */
  seriesName?: string;
  /** Zero-based index in the source series. */
  datumIndex: number;
  /** Native source X value. */
  x: X;
  /** Raw source Y value. */
  y: number;
  /** Bar orientation. */
  mode: 'bar' | 'horizontalBar';
  /** Resolved multi-series bar layout. */
  layout: BarLayout;
}>;
/** Formats one rendered bar value. */
type ValueLabelFormatter<X extends ChartX = number> = (value: number, context: ValueLabelContext<X>) => number | string;
/** Enables bar endpoint labels or configures their text and ANSI color. */
type ChartValueLabels<X extends ChartX = number> = boolean | {
  /** Formats the rendered value; normalized layouts receive a percentage. */
  formatter?: ValueLabelFormatter<X>;
  /** ANSI color applied to every value label. */
  color?: Color;
};
//#endregion
//#region src/types/overlays.d.ts
/** Numeric vertical and/or horizontal reference line. */
type Threshold = {
  /** X coordinate for a vertical reference line. */
  x?: number;
  /** Y coordinate for a horizontal reference line. */
  y?: number;
  /** ANSI color applied to the reference line. */
  color?: Color;
};
/** Point overlay positioned in numeric data coordinates. */
type GraphPoint = {
  /** Numeric X coordinate. */
  x: number;
  /** Numeric Y coordinate. */
  y: number;
  /** ANSI color applied to the point glyph. */
  color?: Color;
};
//#endregion
//#region src/constants/ansi.d.ts
/**
 * Maps supported color names to ANSI SGR sequences.
 */
declare const ANSI_COLORS: {
  readonly ansiBlack: "[30m";
  readonly ansiRed: "[31m";
  readonly ansiGreen: "[32m";
  readonly ansiYellow: "[33m";
  readonly ansiBlue: "[34m";
  readonly ansiMagenta: "[35m";
  readonly ansiCyan: "[36m";
  readonly ansiWhite: "[37m";
  readonly ansiBrightBlack: "[90m";
  readonly ansiBrightRed: "[91m";
  readonly ansiBrightGreen: "[92m";
  readonly ansiBrightYellow: "[93m";
  readonly ansiBrightBlue: "[94m";
  readonly ansiBrightMagenta: "[95m";
  readonly ansiBrightCyan: "[96m";
  readonly ansiBrightWhite: "[97m";
};
/**
 * ANSI sequence that clears active terminal styling.
 */
declare const ANSI_RESET = "[0m";
//#endregion
//#region src/constants/layout.d.ts
/**
 * Minimum dimensions and padding constraints shared by plot layout.
 */
declare const LAYOUT: {
  readonly MIN_PLOT_HEIGHT: 3;
  readonly DEFAULT_DECIMAL_PLACES: 3;
  readonly K_FORMAT_THRESHOLD: 1000;
  readonly DEFAULT_PADDING: 2;
  readonly DEFAULT_Y_SHIFT_OFFSET: 1;
};
//#endregion
//#region src/constants/symbols/plot.d.ts
/** Symbols used by plot and structured-chart rendering. */
declare const AXIS: {
  n: string;
  ns: string;
  y: string;
  nse: string;
  nsw: string;
  x: string;
  we: string;
  e: string;
  intersectionXY: string;
  intersectionX: string;
  intersectionY: string;
  y2: string;
};
/**
 * Default line and area glyphs used by plot series.
 */
declare const CHART: {
  we: string;
  wns: string;
  ns: string;
  nse: string;
  wsn: string;
  sne: string;
  area: string;
};
/**
 * Default glyph used for an unoccupied terminal cell.
 */
declare const EMPTY = " ";
/**
 * Default glyphs used for vertical and horizontal thresholds.
 */
declare const THRESHOLDS: {
  x: string;
  y: string;
};
/**
 * Default glyph used for point overlays.
 */
declare const POINT = "●";
//#endregion
//#region src/constants/symbols/index.d.ts
declare const defaultSymbols: {
  readonly plot: {
    readonly axis: {
      n: string;
      ns: string;
      y: string;
      nse: string;
      nsw: string;
      x: string;
      we: string;
      e: string;
      intersectionXY: string;
      intersectionX: string;
      intersectionY: string;
      y2: string;
    };
    readonly chart: {
      we: string;
      wns: string;
      ns: string;
      nse: string;
      wsn: string;
      sne: string;
      area: string;
    };
    readonly empty: " ";
    readonly thresholds: {
      x: string;
      y: string;
    };
    readonly point: "●";
  };
  readonly heatmap: {
    readonly cell: "█";
    readonly belowThreshold: "░";
    readonly aboveThreshold: "█";
    readonly empty: " ";
    readonly gap: "  ";
  };
  readonly sparkline: {
    readonly levels: readonly ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
    readonly empty: " ";
  };
  readonly candlestick: {
    readonly wick: "│";
    readonly rising: "░";
    readonly falling: "█";
    readonly unchanged: "─";
  };
  readonly annotations: {
    readonly span: "░";
    readonly arrowLine: "·";
    readonly arrowHeads: {
      readonly left: "←";
      readonly right: "→";
      readonly up: "↑";
      readonly down: "↓";
      readonly upLeft: "↖";
      readonly upRight: "↗";
      readonly downLeft: "↙";
      readonly downRight: "↘";
    };
    readonly errorBar: {
      readonly horizontal: "─";
      readonly vertical: "│";
      readonly leftCap: "├";
      readonly rightCap: "┤";
      readonly topCap: "┬";
      readonly bottomCap: "┴";
      readonly center: "┼";
    };
  };
  readonly text: {
    readonly ellipsis: "…";
  };
};
/** Public read-only catalog of renderer defaults. Per-call overrides are merged from these values. */
declare const DEFAULT_SYMBOLS: DeepReadonly<typeof defaultSymbols>;
//#endregion
//#region src/types/symbols.d.ts
/** Recursively marks every property and nested value as readonly. */
type DeepReadonly<Value> = Value extends object ? { readonly [Key in keyof Value]: DeepReadonly<Value[Key]>; } : Value;
/** Per-call sparkline glyph overrides. */
type SparklineSymbols = Readonly<{
  /** Exactly eight one-column glyphs ordered from lowest to highest. */
  levels?: readonly [string, string, string, string, string, string, string, string];
  /** One-column glyph used for `null`. */
  empty?: string;
}>;
/** Per-call heatmap glyph overrides. */
type HeatmapSymbols = Readonly<{
  /** Default one-column categorical cell glyph. */
  cell?: string;
  /** Default one-column glyph for values below a threshold. */
  belowThreshold?: string;
  /** Default one-column glyph for values at or above a threshold. */
  aboveThreshold?: string;
  /** One-column glyph used for `null`. */
  empty?: string;
  /** Display-safe text inserted between cells. */
  gap?: string;
}>;
/** Shared candlestick glyph overrides. */
type CandlestickSymbols = Readonly<{
  /** One-column wick glyph. */
  wick?: string;
  /** One-column glyph used when close is greater than open. */
  rising?: string;
  /** One-column glyph used when close is less than open. */
  falling?: string;
  /** One-column glyph used when close equals open. */
  unchanged?: string;
}>;
/** Direction-specific one-column annotation arrowheads. */
type ArrowHeadSymbols = Readonly<{
  /** Left-facing arrowhead. */
  left?: string;
  /** Right-facing arrowhead. */
  right?: string;
  /** Up-facing arrowhead. */
  up?: string;
  /** Down-facing arrowhead. */
  down?: string;
  /** Up-left arrowhead. */
  upLeft?: string;
  /** Up-right arrowhead. */
  upRight?: string;
  /** Down-left arrowhead. */
  downLeft?: string;
  /** Down-right arrowhead. */
  downRight?: string;
}>;
/** One-column glyphs used by annotation error bars. */
type ErrorBarSymbols = Readonly<{
  /** Horizontal whisker glyph. */
  horizontal?: string;
  /** Vertical whisker glyph. */
  vertical?: string;
  /** Left cap glyph. */
  leftCap?: string;
  /** Right cap glyph. */
  rightCap?: string;
  /** Top cap glyph. */
  topCap?: string;
  /** Bottom cap glyph. */
  bottomCap?: string;
  /** Error-bar center glyph. */
  center?: string;
}>;
/** Shared annotation glyph overrides. */
type AnnotationSymbols = Readonly<{
  /** One-column reference-span fill glyph. */
  span?: string;
  /** One-column arrow-line glyph. */
  arrowLine?: string;
  /** Direction-specific arrowhead glyphs. */
  arrowHeads?: ArrowHeadSymbols;
  /** Error-bar glyphs. */
  errorBar?: ErrorBarSymbols;
}>;
/** Symbols shared by plot, renderChart, and candlestick. */
type Symbols = {
  /** Axis line, tick, boundary, and intersection glyph overrides. */
  axis?: Partial<typeof AXIS>;
  /** Line and filled-area glyph overrides. */
  chart?: Partial<typeof CHART>;
  /** One-column glyph for unoccupied plot cells. */
  empty?: string;
  /** One-column glyph painted behind plot data. */
  background?: string;
  /** One-column glyph used for the plot border. */
  border?: string;
  /** Horizontal and vertical threshold glyph overrides. */
  thresholds?: Partial<typeof THRESHOLDS>;
  /** One-column point glyph. */
  point?: string;
  /** Shared candlestick glyph overrides. */
  candlestick?: CandlestickSymbols;
  /** Shared annotation glyph overrides. */
  annotations?: AnnotationSymbols;
  /** One-column glyph used when labels are truncated. */
  ellipsis?: string;
};
//#endregion
//#region src/types/annotations.d.ts
/** Metadata shared by every structured-chart annotation. */
type ChartAnnotationBase = Readonly<{
  /** Unique annotation identifier. */
  id: string;
  /** ANSI color applied to the complete annotation. */
  color?: Color;
}>;
/** Reference region spanning an inclusive X or Y interval. */
type ChartSpanAnnotation<X extends ChartX = number> = ChartAnnotationBase & (Readonly<{
  /** Span annotation discriminator. */
  type: 'span';
  /** Fills an X-axis interval across the complete plot height. */
  axis: 'x';
  /** Inclusive native interval start. */
  from: X;
  /** Inclusive native interval end. */
  to: X;
  /** One-column fill glyph. */
  symbol?: string;
}> | Readonly<{
  /** Span annotation discriminator. */
  type: 'span';
  /** Fills a Y-axis interval across the complete plot width. */
  axis: 'y';
  /** Inclusive numeric interval start. */
  from: number;
  /** Inclusive numeric interval end. */
  to: number;
  /** One-column fill glyph. */
  symbol?: string;
}>);
/** Text anchored at one data coordinate. */
type ChartTextAnnotation<X extends ChartX = number> = ChartAnnotationBase & Readonly<{
  /** Text annotation discriminator. */
  type: 'text';
  /** Native X anchor. */
  x: X;
  /** Numeric Y anchor. */
  y: number;
  /** Display-safe terminal text. */
  text: string;
  /** Horizontal placement relative to the anchor. Defaults to `right`. */
  align?: 'left' | 'center' | 'right';
}>;
/** Arrow connecting two data coordinates. */
type ChartArrowAnnotation<X extends ChartX = number> = ChartAnnotationBase & Readonly<{
  /** Arrow annotation discriminator. */
  type: 'arrow';
  /** Native-X/numeric-Y path start. */
  from: readonly [x: X, y: number];
  /** Native-X/numeric-Y path end and arrowhead position. */
  to: readonly [x: X, y: number];
  /** One-column path glyph. */
  lineSymbol?: string;
}>;
/** Symmetric error magnitude or `[minus, plus]` asymmetric magnitudes. */
type ChartErrorMagnitude = number | readonly [minus: number, plus: number];
/** Error whiskers centered on one data coordinate. */
type ChartErrorBarAnnotation<X extends ChartX = number> = ChartAnnotationBase & Readonly<{
  /** Error-bar annotation discriminator. */
  type: 'errorBar';
  /** Native X center. */
  x: X;
  /** Numeric Y center. */
  y: number;
  /** Symmetric or asymmetric Y-axis error magnitude. */
  yError?: ChartErrorMagnitude;
}> & ([X] extends [string] ? Readonly<{
  xError?: never;
}> : Readonly<{
  /** Symmetric or asymmetric X-axis error magnitude. */
  xError?: ChartErrorMagnitude;
}>);
/** Any supported structured-chart annotation. */
type ChartAnnotation<X extends ChartX = number> = ChartSpanAnnotation<X> | ChartTextAnnotation<X> | ChartArrowAnnotation<X> | ChartErrorBarAnnotation<X>;
//#endregion
//#region src/types/render-chart.d.ts
/** A structured chart datum. A null y-value creates a gap. */
type ChartDatum<X extends ChartX = ChartX> = readonly [x: X, y: number | null];
/** One independently styled series in a structured chart. */
type ChartSeries<X extends ChartX = ChartX> = {
  /** Unique series identifier used by legends and callback context. */
  id: string;
  /** Human-readable series label. Defaults to `id`. */
  name?: string;
  /** Native-X/numeric-Y values; `null` creates a continuity gap. */
  data: readonly ChartDatum<X>[];
  /** Series rendering primitive. Defaults to `line`. */
  mode?: GraphMode;
  /** Line-segment interpolation. Defaults to `step`. */
  interpolation?: Interpolation;
  /** Static ANSI series color. */
  color?: Color;
  /** Dynamic per-cell series-color strategy. */
  coloring?: Coloring;
  /** Fills the region between a line and the X-axis baseline. */
  fillArea?: boolean;
  /** Custom glyph callback for occupied series cells. */
  lineFormatter?: (args: LineFormatterArgs) => CustomSymbol | CustomSymbol[];
  /** Y-axis assignment. Defaults to `primary`. */
  yAxis?: 'primary' | 'secondary';
};
/** Legend configuration and optional entity selection by id. */
type ChartLegend = {
  /** Placement relative to the plot. */
  position: LegendPosition;
  /** `true` shows all series; an ID array selects and orders entries. */
  series?: boolean | readonly string[];
  /** `true` shows all points; an ID array selects and orders entries. */
  points?: boolean | readonly string[];
  /** `true` shows all thresholds; an ID array selects and orders entries. */
  thresholds?: boolean | readonly string[];
  /** ANSI color applied to legend labels. */
  color?: Color;
};
/** Named overlay point for a structured chart. */
type ChartOverlayPoint<X extends ChartX = number> = Omit<GraphPoint, 'x'> & {
  /** Unique point identifier used by legends. */
  id: string;
  /** Human-readable point label. Defaults to `id`. */
  name?: string;
  /** Native X coordinate. */
  x: X;
};
/** Named threshold for a structured chart. */
type ChartThreshold<X extends ChartX = number> = Omit<Threshold, 'x'> & {
  /** Unique threshold identifier used by legends. */
  id: string;
  /** Human-readable threshold label. Defaults to `id`. */
  name?: string;
  /** Optional native X coordinate for a vertical reference line. */
  x?: X;
};
/** Complete structured chart specification. */
type ChartSpec<X extends ChartX = number> = {
  /** Structured series collection. May be empty; explicit axis domains can define an empty frame. */
  series: readonly ChartSeries<X>[];
  /** Fixed plot width or `auto` for active terminal columns. Defaults to 60. */
  width?: ChartWidth;
  /** Plot height in terminal rows. Defaults to 15 unless derived. */
  height?: number;
  /** Desired physical width-to-height ratio used when height is derived. */
  aspectRatio?: number;
  /** Title rendered above the chart. */
  title?: string;
  /** ANSI color applied to the title. */
  titleColor?: Color;
  /** Line behavior outside explicit domains. Defaults to `discard`. */
  overflow?: Overflow;
  /** Plot-cell backend. Defaults to `ascii`. */
  renderer?: Renderer;
  /** Native X-axis configuration. */
  xAxis?: XAxis<X>;
  /** Primary numeric Y-axis configuration. */
  yAxis?: YAxis;
  /** Independently scaled right-side Y-axis configuration. */
  secondaryYAxis?: YAxis;
  /** Legend placement, entity selection, and ANSI color. */
  legend?: ChartLegend;
  /** Explicit numeric X/Y axis intersection. */
  axisCenter?: MaybePoint;
  /** Named point overlays rendered on the primary Y-axis. */
  points?: readonly ChartOverlayPoint<X>[];
  /** Named reference lines rendered on the primary Y-axis. */
  thresholds?: readonly ChartThreshold<X>[];
  /** Data-coordinate spans, text, arrows, and error bars. */
  annotations?: readonly ChartAnnotation<X>[];
  /** Per-call glyph overrides. */
  symbols?: Symbols;
  /** ANSI color applied to the configured border glyph. */
  borderColor?: Color;
  /** ANSI color applied to background glyphs. */
  backgroundColor?: Color;
  /** Logs out-of-bounds drawing attempts for diagnostics. */
  debugMode?: boolean;
  /** Shared arrangement for multi-series bars. Defaults to `overlap`. */
  barLayout?: BarLayout;
  /** Enables bar endpoint labels or configures their text and color. */
  valueLabels?: ChartValueLabels<X>;
};
/** Renders a structured chart specification. */
type RenderChart = <X extends ChartX>(spec: ChartSpec<X>) => string;
//#endregion
//#region src/types/candlestick.d.ts
/** One financial OHLC sample positioned on a numeric X axis. */
type CandlestickDatum = readonly [x: number, open: number, high: number, low: number, close: number];
/** Body style for one candlestick price direction. */
type CandlestickMarkStyle = Readonly<{
  /** One-column body glyph. */
  symbol?: string;
  /** ANSI color applied to the body and wick. */
  color?: Color;
}>;
/** Symbols and colors used to distinguish candle directions. */
type CandlestickStyle = Readonly<{
  /** One-column wick glyph. */
  wick?: string;
  /** Style used when close is greater than open. */
  rising?: CandlestickMarkStyle;
  /** Style used when close is less than open. */
  falling?: CandlestickMarkStyle;
  /** Style used when close equals open. */
  unchanged?: CandlestickMarkStyle;
}>;
/** Complete candlestick chart specification. */
type CandlestickSpec = Readonly<{
  /** Unique-X OHLC tuples satisfying `low <= open/close <= high`. */
  data: readonly CandlestickDatum[];
  /** Plot width in terminal columns. */
  width?: number;
  /** Plot height in terminal rows. */
  height?: number;
  /** Title rendered above the chart. */
  title?: string;
  /** Numeric X-axis configuration. */
  xAxis?: XAxis<number>;
  /** Numeric Y-axis configuration. */
  yAxis?: YAxis;
  /** Per-direction body colors and glyphs plus a wick glyph. */
  style?: CandlestickStyle;
  /** Named horizontal or vertical reference lines. */
  thresholds?: readonly ChartThreshold<number>[];
  /** Shared symbol overrides. `style` glyphs take precedence. */
  symbols?: Symbols;
  /** Logs out-of-bounds drawing attempts for diagnostics. */
  debugMode?: boolean;
}>;
/** Renders a candlestick chart from OHLC data. */
type Candlestick = (spec: CandlestickSpec) => string;
//#endregion
//#region src/constants/errors.d.ts
/** Stable machine-readable error-code catalog used by public chart errors. */
declare const CHART_ERROR_CODES: {
  readonly ERR_CHART_INVALID_TYPE: "ERR_CHART_INVALID_TYPE";
  readonly ERR_CHART_INVALID_VALUE: "ERR_CHART_INVALID_VALUE";
  readonly ERR_CHART_DUPLICATE_ID: "ERR_CHART_DUPLICATE_ID";
  readonly ERR_CHART_OUT_OF_DOMAIN: "ERR_CHART_OUT_OF_DOMAIN";
  readonly ERR_CHART_LAYOUT: "ERR_CHART_LAYOUT";
};
//#endregion
//#region src/types/errors.d.ts
/** Stable machine-readable chart error-code value. */
type ChartErrorCode = (typeof CHART_ERROR_CODES)[keyof typeof CHART_ERROR_CODES];
//#endregion
//#region src/types/heatmap.d.ts
/** One discrete value rendered in a heatmap cell. Null reserves an empty cell. */
type HeatmapValue = string | number | null;
/** Visual mapping for one non-null heatmap value. */
type HeatmapLevel = Readonly<{
  /** Exact non-null cell value matched by this level. */
  value: Exclude<HeatmapValue, null>;
  /** One-column glyph. Defaults to the heatmap cell symbol. */
  symbol?: string;
  /** ANSI color applied to matching cells and their legend marker. */
  color?: Color;
  /** Legend text. Defaults to the string form of `value`. */
  label?: string;
}>;
/** Binary visual mapping selected by comparing numeric cells with one threshold. */
type HeatmapThreshold = Readonly<{
  /** Finite comparison value. */
  value: number;
  /** ANSI color used for cells below the threshold. */
  belowColor: Color;
  /** Color used when a cell value equals or exceeds the threshold. */
  aboveColor: Color;
  /** One-column glyph used below the threshold. */
  belowSymbol?: string;
  /** One-column glyph used at or above the threshold. */
  aboveSymbol?: string;
  /** Legend text for values below the threshold. */
  belowLabel?: string;
  /** Legend text for values at or above the threshold. */
  aboveLabel?: string;
}>;
type HeatmapBaseSpec = Readonly<{
  /** Optional row labels; length must match the data row count. */
  rows?: readonly string[];
  /** Optional column labels; length must match the widest data row. */
  columns?: readonly string[];
  /** Title rendered above the matrix. */
  title?: string;
  /** Renders a level or threshold legend below the matrix. */
  legend?: boolean;
  /** Per-call glyph overrides. */
  symbols?: HeatmapSymbols;
}>;
/** Complete discrete heatmap or status-matrix specification. */
type HeatmapSpec = HeatmapBaseSpec & (Readonly<{
  /** Matrix of categorical values; `null` reserves an empty cell. */
  data: readonly (readonly HeatmapValue[])[];
  /** Exact visual mapping for categorical or already-binned values. */
  levels: readonly HeatmapLevel[];
  threshold?: never;
}> | Readonly<{
  /** Matrix of finite numeric values; `null` reserves an empty cell. */
  data: readonly (readonly (number | null)[])[];
  levels?: never;
  /** Binary visual mapping for raw numeric values. */
  threshold: HeatmapThreshold;
}>);
/** Renders a discrete heatmap or status matrix. */
type Heatmap = (spec: HeatmapSpec) => string;
//#endregion
//#region src/types/histogram.d.ts
/** Histogram bin represented by its midpoint and count. */
type HistogramDatum = readonly [x: number, count: number];
/** Numeric histogram data accepted by `plot`. */
type HistogramData = readonly HistogramDatum[];
/** Options for deriving histogram bins from raw samples. */
type HistogramOptions = {
  /** Positive integer bin count. Defaults to Sturges' formula. */
  binCount?: number;
};
//#endregion
//#region src/types/plot.d.ts
/** Public plot datum. A null y-value creates a gap. */
type PlotDatum = readonly [x: number, y: number | null];
/** One plot series with optional missing-value gaps. */
type PlotLine = readonly PlotDatum[];
/** Coordinates accepted by plot. */
type PlotCoordinates = PlotLine | readonly PlotLine[];
/** Legend placement, labels, and color for `plot`. */
type Legend = {
  /** Placement relative to the plot. Defaults to `bottom`. */
  position?: LegendPosition;
  /** One series label or labels indexed by source series. */
  series?: string | string[];
  /** One point label or labels indexed by overlay point. */
  points?: string | string[];
  /** One threshold label or labels indexed by threshold. */
  thresholds?: string | string[];
  /** ANSI color applied to legend labels. */
  color?: Color;
};
/** Chooses one static series color from its index and complete input. */
type ColorGetter = (series: number, coordinates: MultiLine) => Color;
/** One color, colors indexed by series, or a series-color callback. */
type Colors = Color | Color[] | ColorGetter;
/** Complete configuration for numeric `plot` rendering. */
type Settings = {
  /** Static series color configuration. */
  color?: Colors;
  /** Fixed plot width or `auto` for active terminal columns. Defaults to an input-derived width. */
  width?: ChartWidth;
  /** Plot height in terminal rows. Defaults to an input-derived height unless `aspectRatio` applies. */
  height?: number;
  /** Desired physical width-to-height ratio used when height is derived. */
  aspectRatio?: number;
  /** Explicit numeric Y extent as `[minimum, maximum]`. */
  yRange?: [number, number];
  /** Line behavior outside explicit domains. Defaults to `discard`. */
  overflow?: Overflow;
  /** Plot-cell backend. Defaults to `ascii`. */
  renderer?: Renderer;
  /** Reserves enough width for complete Y-axis tick labels. */
  showTickLabel?: boolean;
  /** Hides the X-axis line, ticks, labels, and axis label. */
  hideXAxis?: boolean;
  /** Hides X-axis tick markers and labels while retaining the axis line. */
  hideXAxisTicks?: boolean;
  /** Hides the Y-axis line, ticks, labels, and axis label. */
  hideYAxis?: boolean;
  /** Hides Y-axis tick markers and labels while retaining the axis line. */
  hideYAxisTicks?: boolean;
  /** Explicit finite X-axis tick values. */
  customXAxisTicks?: number[];
  /** Explicit finite Y-axis tick values. */
  customYAxisTicks?: number[];
  /** Title rendered above the chart. */
  title?: string;
  /** ANSI color applied to the title. */
  titleColor?: Color;
  /** X-axis label. */
  xLabel?: string;
  /** Y-axis label. */
  yLabel?: string;
  /** Numeric horizontal and/or vertical reference lines. */
  thresholds?: Threshold[];
  /** Point overlays rendered in data coordinates. */
  points?: GraphPoint[];
  /** Fills the region between line series and the X-axis baseline. */
  fillArea?: boolean;
  /** Legend placement, labels, and ANSI color. */
  legend?: Legend;
  /** Explicit X/Y axis intersection; `undefined` preserves an inferred coordinate. */
  axisCenter?: MaybePoint;
  /** Shared numeric axis-label formatter. Structured axis formatters take precedence. */
  formatter?: Formatter;
  /** Custom glyph callback for occupied series cells. */
  lineFormatter?: (args: LineFormatterArgs) => CustomSymbol | CustomSymbol[];
  /** Per-call glyph overrides. */
  symbols?: Symbols;
  /** ANSI color applied to the configured border glyph. */
  borderColor?: Color;
  /** ANSI color applied to background glyphs. */
  backgroundColor?: Color;
  /** Graph primitive. Defaults to `line`. */
  mode?: GraphMode;
  /** Line-segment interpolation. Defaults to `step`. */
  interpolation?: Interpolation;
  /** Shared or per-series dynamic color strategy. */
  coloring?: Coloring | readonly (Coloring | undefined)[];
  /** Multi-series bar arrangement. Defaults to `overlap`. */
  barLayout?: BarLayout;
  /** Enables bar endpoint labels or configures their text and color. */
  valueLabels?: ChartValueLabels;
  /** Logs out-of-bounds drawing attempts for diagnostics. */
  debugMode?: boolean;
  /** Structured X-axis fields; each supplied field overrides its flat alias. */
  xAxis?: XAxis;
  /** Structured Y-axis fields; each supplied field overrides its flat alias. */
  yAxis?: YAxis;
};
/** Renders numeric coordinates as a terminal chart. */
type Plot = (coordinates: PlotCoordinates, settings?: Settings) => string;
//#endregion
//#region src/types/sparkline.d.ts
/** One color for all glyphs or colors mapped by input position. */
type SparklineColor = Color | readonly (Color | undefined)[];
/** Colors selected by comparing each finite value with one numeric threshold. */
type SparklineThreshold = Readonly<{
  /** Finite comparison value. */
  value: number;
  /** ANSI color used for values below the threshold. */
  belowColor: Color;
  /** Color used when a value equals or exceeds the threshold. */
  aboveColor: Color;
}>;
/** Visual options for compact sparkline output. */
type SparklineOptions = Readonly<{
  /** Per-call level and empty-cell glyph overrides. */
  symbols?: SparklineSymbols;
}> & ({
  /** ANSI color applied globally or mapped one-to-one with input values. */
  color?: SparklineColor;
  threshold?: never;
} | {
  color?: never;
  /** ANSI colors selected from each finite value's threshold relation. */
  threshold: SparklineThreshold;
});
//#endregion
//#region src/types/terminal.d.ts
/** Styled terminal grapheme and its visible column width. */
type DisplayToken = {
  text: string;
  width: number;
};
//#endregion
//#region src/services/chart/render.d.ts
/**
 * Renders chart.
 * @param {ChartSpec<X>} rawSpec - The raw spec.
 * @returns {string} - Computed result.
 */
declare const renderChart: RenderChart;
//#endregion
//#region src/services/plot/plot.d.ts
/**
 * Renders legacy coordinate input as a terminal chart.
 * @param {PlotCoordinates} coordinates - The coordinates.
 * @param {Settings | undefined} settings - The settings.
 * @returns {string} - Computed result.
 */
declare const plot: Plot;
//#endregion
//#region src/services/renderers/candlestick.d.ts
/**
 * Renders finite OHLC tuples as one-cell candlesticks on structured chart axes.
 * @param {CandlestickSpec} value - Candlestick data, styling, axes, and frame options.
 * @returns {string} - Terminal chart text.
 */
declare const candlestick: Candlestick;
//#endregion
//#region src/services/renderers/types.d.ts
/** Callable heatmap renderer contract. */
type HeatmapRenderer = (spec: HeatmapSpec) => string;
/** Callable sparkline renderer contract. */
type SparklineRenderer = (values: readonly (number | null)[], options?: SparklineOptions) => string;
/** Overloaded callable histogram normalizer and binning contract. */
type HistogramRenderer = {
  (input: readonly number[], options?: HistogramOptions): HistogramData;
  (input: HistogramData): HistogramData;
};
//#endregion
//#region src/services/renderers/heatmap.d.ts
/**
 * Renders a categorical or threshold-colored heatmap with optional labels and legend.
 * @param {HeatmapSpec} spec - Matrix data and exact-level or numeric-threshold mapping.
 * @returns {string} - Display-width-aligned terminal text.
 */
declare const heatmap: HeatmapRenderer;
//#endregion
//#region src/services/renderers/histogram.d.ts
/**
 * Converts raw samples or pre-counted buckets into normalized histogram data.
 * @param {readonly number[] | HistogramData} input - Raw samples or histogram buckets.
 * @param {HistogramOptions} [options] - Binning options used for raw samples.
 * @returns {HistogramData} - Sorted and normalized histogram buckets.
 */
declare const histogram: HistogramRenderer;
//#endregion
//#region src/services/renderers/sparkline.d.ts
/**
 * Renders finite values as a compact Unicode block sparkline.
 * @param {readonly (number | null)[]} values - Finite numeric values with optional null gaps.
 * @param {SparklineOptions} [options] - Optional ANSI color configuration.
 * @returns {string} - One display cell per input value.
 */
declare const sparkline: SparklineRenderer;
//#endregion
//#region src/services/errors.d.ts
/** Type/shape error with stable chart metadata. */
declare class ChartTypeError extends TypeError {
  /** Stable machine-readable category for the validation failure. */
  readonly code: ChartErrorCode;
  /** Public input path that failed validation. */
  readonly path: string;
  /**
   * Creates a type or shape error with stable chart metadata.
   * @param {ChartErrorCode} code - Machine-readable chart error code.
   * @param {string} path - Public input path that failed validation.
   * @param {string} message - Human-readable validation failure.
   */
  constructor(code: ChartErrorCode, path: string, message: string);
}
/** Range/value error with stable chart metadata. */
declare class ChartRangeError extends RangeError {
  /** Stable machine-readable category for the validation failure. */
  readonly code: ChartErrorCode;
  /** Public input path that failed validation. */
  readonly path: string;
  /**
   * Creates a range or value error with stable chart metadata.
   * @param {ChartErrorCode} code - Machine-readable chart error code.
   * @param {string} path - Public input path that failed validation.
   * @param {string} message - Human-readable validation failure.
   */
  constructor(code: ChartErrorCode, path: string, message: string);
}
//#endregion
export { ANSI_COLORS, ANSI_RESET, AXIS, AnnotationSymbols, ArrowHeadSymbols, AxisFormatter, BarLayout, CHART, Candlestick, CandlestickDatum, CandlestickMarkStyle, CandlestickSpec, CandlestickStyle, CandlestickSymbols, ChartAnnotation, ChartAnnotationBase, ChartArrowAnnotation, ChartAxis, ChartDatum, ChartErrorBarAnnotation, CHART_ERROR_CODES as ChartErrorCode, ChartErrorMagnitude, ChartLegend, ChartOverlayPoint, ChartRangeError, ChartSeries, ChartSpanAnnotation, ChartSpec, ChartTextAnnotation, ChartThreshold, ChartTypeError, ChartValueLabels, ChartWidth, ChartX, Color, ColorContext, ColorGetter, Coloring, Colors, Coordinates, CustomSymbol, DEFAULT_SYMBOLS, DeepReadonly, DisplayToken, EMPTY, ErrorBarSymbols, Formatter, FormatterHelpers, Graph, GraphMode, GraphPoint, Heatmap, HeatmapLevel, HeatmapSpec, HeatmapSymbols, HeatmapThreshold, HeatmapValue, HistogramData, HistogramDatum, HistogramOptions, Interpolation, LAYOUT, LabelCollisionPolicy, Legend, LegendPosition, LineFormatterArgs, MaybePoint, MultiLine, Overflow, POINT, Plot, PlotCoordinates, PlotDatum, PlotLine, Point, RenderChart, Renderer, Settings, SingleLine, SparklineColor, SparklineOptions, SparklineSymbols, SparklineThreshold, Symbols, THRESHOLDS, Threshold, ValueLabelContext, ValueLabelFormatter, XAxis, XAxisDomain, XScale, YAxis, candlestick, plot as default, plot, heatmap, histogram, renderChart, sparkline };