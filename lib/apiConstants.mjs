export const API_ERROR_CODES = {
  invalidInputJson: "INVALID_INPUT_JSON",
  invalidSettingsJson: "INVALID_SETTINGS_JSON",
  missingInput: "MISSING_INPUT",
  invalidBodyJson: "INVALID_BODY_JSON",
  invalidBody: "INVALID_BODY",
  invalidChartData: "INVALID_CHART_DATA",
  payloadTooLarge: "PAYLOAD_TOO_LARGE",
  queryTooLong: "QUERY_TOO_LONG",
  tooManySeries: "TOO_MANY_SERIES",
  tooManyPoints: "TOO_MANY_POINTS",
  tooManyTicks: "TOO_MANY_TICKS",
  chartTooWide: "CHART_TOO_WIDE",
  chartTooTall: "CHART_TOO_TALL",
};

// Shared by the /api route and the playground so a shared link can never ask
// the browser for more than the server would render. The largest chart the
// site itself shows is 120 columns × 20 rows, so these leave ample headroom.
export const CHART_LIMITS = Object.freeze({
  maxWidth: 300,
  maxHeight: 150,
  maxPoints: 10_000,
  maxSeries: 20,
  maxAxisTicks: 300,
});

export const API_REQUEST_LIMITS = Object.freeze({
  maxBodyBytes: 256 * 1024,
  maxQueryLength: 8 * 1024,
});

export const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
};

export const TEXT_HEADERS = {
  "content-type": "text/plain; charset=utf-8",
};

export const GET_CACHE_HEADERS = {
  "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
};
