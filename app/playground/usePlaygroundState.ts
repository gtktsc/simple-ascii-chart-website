"use client";

import { useState } from "react";
import type { Coordinates, Settings } from "simple-ascii-chart";
import {
  DEFAULT_PLAYGROUND_INPUT,
  DEFAULT_PLAYGROUND_OPTIONS,
} from "../../lib/siteConstants";
import {
  parsePlaygroundInput,
  parsePlaygroundOptions,
} from "../../lib/playgroundQuery.mjs";
import { clampChartPayload } from "../../lib/chartLimits.mjs";

type PlaygroundState = {
  input: Coordinates;
  limited: boolean;
  options: Settings;
};

function getBrowserSearch() {
  return typeof window === "undefined" ? "" : window.location.search;
}

// Shared links are untrusted: clamp them to the API limits before the chart
// renders so a URL cannot ask the browser for a multi-million-cell grid.
function readPlaygroundState(): PlaygroundState {
  const search = getBrowserSearch();
  const payload = clampChartPayload(
    parsePlaygroundInput(search, DEFAULT_PLAYGROUND_INPUT),
    parsePlaygroundOptions(search, DEFAULT_PLAYGROUND_OPTIONS),
  );

  return {
    input: payload.input,
    limited: payload.clamped,
    options: payload.settings,
  };
}

export function usePlaygroundState() {
  const [state] = useState(readPlaygroundState);

  return state;
}
