import { describe, test } from "vitest";
import assert from "node:assert/strict";
import plot from "simple-ascii-chart";
import {
  CHART_LIMITS,
  clampChartPayload,
  getChartLimitMessageValues,
  getTerminalColumns,
  resolveChartSize,
  splitChartSeries,
} from "../lib/chartLimits.mjs";

const line = (length, y = (index) => index % 10) =>
  Array.from({ length }, (_, index) => [index, y(index)]);
const countRows = (output) => output.split("\n").length;

describe("chart size resolution", () => {
  test("terminal columns fall back to 80 without a usable TTY width", () => {
    assert.equal(getTerminalColumns(120), 120);
    assert.equal(getTerminalColumns(0), 80);
    assert.equal(getTerminalColumns(undefined), 80);
    assert.equal(typeof getTerminalColumns(), "number");
  });

  test("splits single, multi-line, and invalid input conservatively", () => {
    assert.deepEqual(splitChartSeries("bad"), { multiLine: false, series: [] });
    assert.deepEqual(splitChartSeries([[1, 2]]), {
      multiLine: false,
      series: [[[1, 2]]],
    });
    assert.deepEqual(splitChartSeries([[[1, 2]], "oops"]), {
      multiLine: true,
      series: [[[1, 2]], []],
    });
  });

  test("derives width from points and height from the Y span like the library", () => {
    const input = line(40);
    const size = resolveChartSize([input], {});
    const rendered = plot(input);

    assert.deepEqual(size, { height: 10, width: 40 });
    // Library output adds axis rows/columns around the plot area.
    assert.ok(countRows(rendered) >= size.height);
    assert.deepEqual(
      resolveChartSize([[[0, 1], [1, "x"], "bad"]], { axisCenter: [5, 40] }),
      { height: 40, width: 4 },
    );
    assert.deepEqual(resolveChartSize([[]], {}), { height: 1, width: 0 });
  });

  test("handles explicit, auto, aspect-ratio, and invalid dimensions", () => {
    const series = [line(4)];

    assert.deepEqual(resolveChartSize(series, { height: 9, width: 30 }), {
      height: 9,
      width: 30,
    });
    assert.deepEqual(resolveChartSize(series, { width: "auto" }, 100), {
      height: 25,
      width: 100,
    });
    assert.deepEqual(resolveChartSize(series, { aspectRatio: 0.01, width: 30 }), {
      height: 1500,
      width: 30,
    });
    assert.deepEqual(resolveChartSize(series, { aspectRatio: -1, width: 30 }), {
      height: 0,
      width: 30,
    });
    assert.deepEqual(resolveChartSize(series, { height: "tall", width: "wide" }), {
      height: 0,
      width: 0,
    });
  });

  test("sizes grouped bars by categories times series", () => {
    const series = [
      [
        [0, 1],
        [1, 2],
      ],
      [[0, 3], "bad"],
    ];

    assert.deepEqual(
      resolveChartSize(series, { barLayout: "grouped", mode: "bar" }).width,
      8,
    );
    assert.deepEqual(
      resolveChartSize(series, { barLayout: "grouped", mode: "horizontalBar" })
        .height,
      8,
    );
  });
});

describe("limit copy", () => {
  test("formats limit values for copy", () => {
    assert.deepEqual(getChartLimitMessageValues(), {
      maxAxisTicks: "300",
      maxHeight: "150",
      maxPoints: "10,000",
      maxSeries: "20",
      maxWidth: "300",
    });
  });
});

describe("playground clamping", () => {
  test("returns payloads inside the limits unchanged", () => {
    const input = line(5);
    const settings = { height: 10, width: 30, xAxis: { ticks: 3 } };
    const result = clampChartPayload(input, settings);

    assert.equal(result.clamped, false);
    assert.equal(result.input, input);
    assert.equal(result.settings, settings);
    assert.deepEqual(clampChartPayload("bad", undefined), {
      clamped: false,
      input: "bad",
      settings: undefined,
    });
  });

  test("trims series and points to the shared budget", () => {
    const multi = Array.from({ length: 25 }, () => line(600));
    const clampedMulti = clampChartPayload(multi, { height: 10, width: 30 });

    assert.equal(clampedMulti.clamped, true);
    assert.equal(clampedMulti.input.length, CHART_LIMITS.maxSeries);
    assert.equal(
      clampedMulti.input.reduce((total, series) => total + series.length, 0),
      CHART_LIMITS.maxSeries * 500,
    );

    const many = Array.from({ length: 2 }, () => line(6000));
    const clampedMany = clampChartPayload(many, { height: 10, width: 30 });
    assert.deepEqual(
      clampedMany.input.map((series) => series.length),
      [6000, 4000],
    );

    const single = clampChartPayload(line(12_000), { height: 10, width: 30 });
    assert.equal(single.input.length, CHART_LIMITS.maxPoints);
    assert.equal(Array.isArray(single.input[0]), true);
    assert.equal(typeof single.input[0][0], "number");
  });

  test("clamps explicit sizes and tick counts without mutating the original", () => {
    const settings = {
      customXAxisTicks: Array.from({ length: 400 }, (_, index) => index),
      height: 9999,
      width: 20000,
      xAxis: { label: "x", ticks: 1e6 },
      yAxis: "bad",
    };
    const result = clampChartPayload(line(5), settings);

    assert.equal(result.clamped, true);
    assert.equal(result.settings.width, CHART_LIMITS.maxWidth);
    assert.equal(result.settings.height, CHART_LIMITS.maxHeight);
    assert.equal(result.settings.customXAxisTicks.length, CHART_LIMITS.maxAxisTicks);
    assert.deepEqual(result.settings.xAxis, { label: "x", ticks: 300 });
    assert.equal(result.settings.yAxis, "bad");
    assert.equal(settings.width, 20000);
    assert.equal(settings.xAxis.ticks, 1e6);
  });

  test("pins derived sizes that would exceed the limits", () => {
    const wide = clampChartPayload(line(500), undefined);
    assert.equal(wide.clamped, true);
    assert.deepEqual(wide.settings, { width: CHART_LIMITS.maxWidth });

    const tall = clampChartPayload([[0, 0], [1, 1e9]], { width: 20 });
    assert.deepEqual(tall.settings, { height: CHART_LIMITS.maxHeight, width: 20 });

    const aspect = clampChartPayload(line(5), { aspectRatio: 0.0001, width: 40 });
    assert.equal(aspect.settings.height, CHART_LIMITS.maxHeight);

    const rendered = plot(tall.input, tall.settings);
    assert.ok(countRows(rendered) <= CHART_LIMITS.maxHeight + 5);
  });
});
