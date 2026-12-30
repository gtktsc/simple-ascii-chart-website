// The most a shared or typed chart may ask of the browser. The largest chart
// the site itself shows is 120 columns × 20 rows, so these leave ample headroom.
export const CHART_LIMITS = Object.freeze({
  maxWidth: 300,
  maxHeight: 150,
  maxPoints: 10_000,
  maxSeries: 20,
  maxAxisTicks: 300,
});

// simple-ascii-chart falls back to 80 columns for `width: "auto"` without a TTY
// and derives the height from a 2:1 aspect ratio in that mode.
const FALLBACK_TERMINAL_COLUMNS = 80;
const DEFAULT_AUTO_ASPECT_RATIO = 2;
const TICK_SETTINGS = ["customXAxisTicks", "customYAxisTicks"];
const AXIS_SETTINGS = ["xAxis", "yAxis"];
const numberFormat = new Intl.NumberFormat("en-US");

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getTerminalColumns(columns = globalThis.process?.stdout?.columns) {
  return Number.isInteger(columns) && columns > 0
    ? columns
    : FALLBACK_TERMINAL_COLUMNS;
}

// Multi-series input is an array whose entries are arrays of points; anything
// else is treated as one series so counts stay conservative for odd shapes.
export function splitChartSeries(input) {
  if (!Array.isArray(input)) {
    return { multiLine: false, series: [] };
  }

  const multiLine = input.some(
    (entry) => Array.isArray(entry) && entry.some(Array.isArray),
  );

  return multiLine
    ? {
        multiLine,
        series: input.map((entry) => (Array.isArray(entry) ? entry : [])),
      }
    : { multiLine, series: [input] };
}

function countPoints(series) {
  return series.reduce((total, line) => total + line.length, 0);
}

function measureYSpan(series, axisCenter) {
  let min = Infinity;
  let max = -Infinity;
  const include = (value) => {
    if (typeof value === "number" && Number.isFinite(value)) {
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  };

  series.forEach((line) =>
    line.forEach((point) => include(Array.isArray(point) ? point[1] : null)),
  );
  include(Array.isArray(axisCenter) ? axisCenter[1] : null);

  return max >= min ? max - min : 0;
}

function getGroupedBarSize(series) {
  const categories = new Set(
    series.flatMap((line) =>
      line.map((point) => (Array.isArray(point) ? point[0] : point)),
    ),
  ).size;

  return categories * series.length + Math.max(0, categories - 1);
}

function toExplicitSize(value) {
  return typeof value === "number" ? value : 0;
}

// Mirrors how simple-ascii-chart sizes a plot so oversized charts are trimmed
// before the library allocates the grid. Invalid values resolve to 0 and are
// left for the library's own validation to report.
export function resolveChartSize(series, settings, terminalColumns = getTerminalColumns()) {
  const { aspectRatio, axisCenter, barLayout, height, mode, width } = settings;
  const groupedSize = barLayout === "grouped" ? getGroupedBarSize(series) : 0;
  const hasAxisColumn = Array.isArray(axisCenter) && typeof axisCenter[0] === "number";
  let resolvedWidth;

  if (width === undefined) {
    resolvedWidth =
      groupedSize && mode === "bar"
        ? groupedSize
        : countPoints(series) + (hasAxisColumn ? 1 : 0);
  } else {
    resolvedWidth = width === "auto" ? terminalColumns : toExplicitSize(width);
  }

  if (height !== undefined) {
    return { height: toExplicitSize(height), width: resolvedWidth };
  }

  if (width === "auto" || aspectRatio !== undefined) {
    const ratio = aspectRatio ?? DEFAULT_AUTO_ASPECT_RATIO;

    return {
      height:
        typeof ratio === "number" && ratio > 0
          ? Math.round(resolvedWidth / (ratio * 2))
          : 0,
      width: resolvedWidth,
    };
  }

  return {
    height:
      groupedSize && mode === "horizontalBar"
        ? groupedSize
        : Math.round(measureYSpan(series, axisCenter) + 1),
    width: resolvedWidth,
  };
}

export function getChartLimitMessageValues() {
  return {
    maxAxisTicks: numberFormat.format(CHART_LIMITS.maxAxisTicks),
    maxHeight: numberFormat.format(CHART_LIMITS.maxHeight),
    maxPoints: numberFormat.format(CHART_LIMITS.maxPoints),
    maxSeries: numberFormat.format(CHART_LIMITS.maxSeries),
    maxWidth: numberFormat.format(CHART_LIMITS.maxWidth),
  };
}

function clampTicks(target, key) {
  const ticks = target[key];

  if (typeof ticks === "number" && ticks > CHART_LIMITS.maxAxisTicks) {
    target[key] = CHART_LIMITS.maxAxisTicks;
    return true;
  }

  if (Array.isArray(ticks) && ticks.length > CHART_LIMITS.maxAxisTicks) {
    target[key] = ticks.slice(0, CHART_LIMITS.maxAxisTicks);
    return true;
  }

  return false;
}

function clampSeries(series) {
  let remaining = CHART_LIMITS.maxPoints;

  return series.slice(0, CHART_LIMITS.maxSeries).map((line) => {
    const kept = line.slice(0, remaining);
    remaining -= kept.length;
    return kept;
  });
}

// Trims shared or typed payloads to the limits so the tab stays usable.
export function clampChartPayload(input, settings, terminalColumns) {
  const { multiLine, series } = splitChartSeries(input);
  const keptSeries = clampSeries(series);
  const inputClamped =
    keptSeries.length < series.length || countPoints(keptSeries) < countPoints(series);
  const nextSettings = isRecord(settings) ? { ...settings } : {};
  let settingsClamped = false;

  if (typeof nextSettings.width === "number" && nextSettings.width > CHART_LIMITS.maxWidth) {
    nextSettings.width = CHART_LIMITS.maxWidth;
    settingsClamped = true;
  }

  if (typeof nextSettings.height === "number" && nextSettings.height > CHART_LIMITS.maxHeight) {
    nextSettings.height = CHART_LIMITS.maxHeight;
    settingsClamped = true;
  }

  TICK_SETTINGS.forEach((key) => {
    settingsClamped = clampTicks(nextSettings, key) || settingsClamped;
  });

  AXIS_SETTINGS.forEach((key) => {
    if (isRecord(nextSettings[key])) {
      const axis = { ...nextSettings[key] };

      if (clampTicks(axis, "ticks")) {
        nextSettings[key] = axis;
        settingsClamped = true;
      }
    }
  });

  if (resolveChartSize(keptSeries, nextSettings, terminalColumns).width > CHART_LIMITS.maxWidth) {
    nextSettings.width = CHART_LIMITS.maxWidth;
    settingsClamped = true;
  }

  if (resolveChartSize(keptSeries, nextSettings, terminalColumns).height > CHART_LIMITS.maxHeight) {
    nextSettings.height = CHART_LIMITS.maxHeight;
    settingsClamped = true;
  }

  return {
    clamped: inputClamped || settingsClamped,
    input: inputClamped ? (multiLine ? keptSeries : keptSeries[0]) : input,
    settings: settingsClamped ? nextSettings : settings,
  };
}
