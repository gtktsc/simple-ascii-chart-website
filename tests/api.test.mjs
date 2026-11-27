import { test } from "vitest";
import assert from "node:assert/strict";
import {
  handleGetChartRequest,
  handlePostChartRequest,
} from "../lib/api.mjs";

async function expectJsonError(response, status, expectedError = {}) {
  assert.equal(response.status, status);
  assert.equal(
    response.headers.get("content-type"),
    "application/json; charset=utf-8"
  );

  const payload = await response.json();

  assert.ok(payload.error);
  assert.equal(typeof payload.error.code, "string");
  assert.equal(typeof payload.error.message, "string");

  if (expectedError.code) {
    assert.equal(payload.error.code, expectedError.code);
  }

  if (expectedError.message) {
    assert.equal(payload.error.message, expectedError.message);
  }

  if (expectedError.details) {
    assert.equal(payload.error.details, expectedError.details);
  }

  return payload;
}

test("GET /api returns chart for valid input", async () => {
  const request = new Request(
    "http://localhost/api?input=%5B%5B1%2C1%5D%2C%5B2%2C3%5D%5D&settings=%7B%22width%22%3A20%2C%22height%22%3A8%7D"
  );

  const response = handleGetChartRequest(request);
  const text = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/plain; charset=utf-8");
  assert.match(text, /[┤▲▶]/);
});

test("GET /api returns structured error on invalid input JSON", async () => {
  const request = new Request("http://localhost/api?input=%5B1,2");
  const response = handleGetChartRequest(request);

  await expectJsonError(response, 400, {
    code: "INVALID_INPUT_JSON",
    message: "Invalid input JSON.",
  });
});

test("GET /api returns structured error on missing input", async () => {
  const request = new Request("http://localhost/api");
  const response = handleGetChartRequest(request);

  await expectJsonError(response, 400, {
    code: "MISSING_INPUT",
    message: "Missing required query parameter: input.",
  });
});

test("GET /api returns structured error on invalid settings JSON", async () => {
  const request = new Request(
    "http://localhost/api?input=%5B%5B1%2C1%5D%5D&settings=%7Bbad"
  );
  const response = handleGetChartRequest(request);

  await expectJsonError(response, 400, {
    code: "INVALID_SETTINGS_JSON",
    message: "Invalid settings JSON.",
  });
});

test("GET /api returns chart error details when plotting fails", async () => {
  const request = new Request(
    `http://localhost/api?input=${encodeURIComponent(JSON.stringify("bad"))}`,
  );
  const response = handleGetChartRequest(request);

  await expectJsonError(response, 400, {
    code: "INVALID_CHART_DATA",
    details: "coordinates: must be an array",
    message: "Unable to render a chart from the given input and settings.",
  });
});

test("POST /api returns chart for valid body", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      input: [
        [1, 1],
        [2, 3],
      ],
      settings: { width: 20, height: 8 },
    }),
  });

  const response = await handlePostChartRequest(request);
  const text = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/plain; charset=utf-8");
  assert.match(text, /[┤▲▶]/);
});

test("POST /api returns structured error on missing input", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ settings: { width: 20 } }),
  });

  const response = await handlePostChartRequest(request);
  await expectJsonError(response, 400, {
    code: "MISSING_INPUT",
    message: "Missing required body field: input.",
  });
});

test("POST /api returns structured error on malformed JSON body", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{ bad json",
  });

  const response = await handlePostChartRequest(request);
  await expectJsonError(response, 400, {
    code: "INVALID_BODY_JSON",
    message: "Request body must be valid JSON.",
  });
});

test("POST /api returns structured error on non-object body", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify([1, 2, 3]),
  });

  const response = await handlePostChartRequest(request);
  await expectJsonError(response, 400, {
    code: "INVALID_BODY",
    message: "Request body must be a JSON object.",
  });
});

test("POST /api returns structured error on null body", async () => {
  const request = new Request("http://localhost/api", {
    body: "null",
    headers: { "content-type": "application/json" },
    method: "POST",
  });

  const response = await handlePostChartRequest(request);
  await expectJsonError(response, 400, {
    code: "INVALID_BODY",
    message: "Request body must be a JSON object.",
  });
});

const CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";

function getRequest(input, settings) {
  const query = new URLSearchParams({ input: JSON.stringify(input) });

  if (settings !== undefined) {
    query.set("settings", JSON.stringify(settings));
  }

  return new Request(`http://localhost/api?${query}`);
}

function postRequest(body, headers = {}) {
  return new Request("http://localhost/api", {
    body,
    headers: { "content-type": "application/json", ...headers },
    method: "POST",
  });
}

function streamRequest(chunks) {
  const encoder = new TextEncoder();

  return new Request("http://localhost/api", {
    body: new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
        controller.close();
      },
    }),
    duplex: "half",
    headers: { "content-type": "application/json" },
    method: "POST",
  });
}

test("GET /api marks successful charts as CDN-cacheable", async () => {
  const response = handleGetChartRequest(
    getRequest([[0, 0], [1, 1]], { height: 5, width: 10 }),
  );

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), CACHE_CONTROL);
});

test("GET /api errors and POST responses are not cache-marked", async () => {
  const error = handleGetChartRequest(new Request("http://localhost/api"));
  const post = await handlePostChartRequest(
    postRequest(JSON.stringify({ input: [[0, 0], [1, 1]] })),
  );

  assert.equal(error.headers.get("cache-control"), null);
  assert.equal(post.status, 200);
  assert.equal(post.headers.get("cache-control"), null);
});

test("GET /api rejects oversized charts before rendering", async () => {
  const response = handleGetChartRequest(
    getRequest([[0, 0], [1, 1]], { height: 20000, width: 20000 }),
  );

  await expectJsonError(response, 400, {
    code: "CHART_TOO_WIDE",
    message:
      "Chart would be 20,000 columns wide; the limit is 300. Set settings.width to 300 or less.",
  });
  assert.equal(response.headers.get("cache-control"), null);
});

test("GET /api rejects input-derived heights over the limit", async () => {
  await expectJsonError(handleGetChartRequest(getRequest([[0, 0], [1, 1e8]])), 400, {
    code: "CHART_TOO_TALL",
  });
});

test("GET /api rejects query strings over the length limit", async () => {
  const input = Array.from({ length: 2000 }, (_, index) => [index, index]);

  await expectJsonError(handleGetChartRequest(getRequest(input)), 400, {
    code: "QUERY_TOO_LONG",
    message:
      "Query string is longer than 8,192 characters. Send larger charts with POST.",
  });
});

test("POST /api rejects too many points and series", async () => {
  const points = Array.from({ length: 10_001 }, (_, index) => [index, 0]);
  const series = Array.from({ length: 21 }, () => [[0, 0]]);

  await expectJsonError(
    await handlePostChartRequest(
      postRequest(JSON.stringify({ input: points, settings: { width: 50 } })),
    ),
    400,
    { code: "TOO_MANY_POINTS" },
  );
  await expectJsonError(
    await handlePostChartRequest(postRequest(JSON.stringify({ input: series }))),
    400,
    { code: "TOO_MANY_SERIES" },
  );
});

test("POST /api returns 413 when content-length exceeds the body limit", async () => {
  const response = await handlePostChartRequest(
    postRequest("{}", { "content-length": String(256 * 1024 + 1) }),
  );

  await expectJsonError(response, 413, {
    code: "PAYLOAD_TOO_LARGE",
    message: "Request body is larger than 256 KB.",
  });
});

test("POST /api returns 413 when the streamed body exceeds the limit", async () => {
  const response = await handlePostChartRequest(
    streamRequest(['{"input":[[0,0]],"pad":"', "x".repeat(256 * 1024), '"}']),
  );

  await expectJsonError(response, 413, { code: "PAYLOAD_TOO_LARGE" });
});

test("POST /api decodes multi-chunk bodies under the limit", async () => {
  const response = await handlePostChartRequest(
    streamRequest(['{"input":[[1,1],', '[2,3]],"settings":{"width":10,"height":4}}']),
  );

  assert.equal(response.status, 200);
  assert.match(await response.text(), /[┤▲▶]/);
});

test("POST /api treats an empty body as invalid JSON", async () => {
  const response = await handlePostChartRequest(
    new Request("http://localhost/api", { method: "POST" }),
  );

  await expectJsonError(response, 400, { code: "INVALID_BODY_JSON" });
});
