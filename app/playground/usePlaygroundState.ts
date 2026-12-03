"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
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

export type PlaygroundState = {
  input: Coordinates;
  limited: boolean;
  options: Settings;
  /** The query the state was read from; a new query remounts the editors. */
  search: string;
};

// Shared links are untrusted: clamp them to the API limits before the chart
// renders so a URL cannot ask the browser for a multi-million-cell grid.
export function readPlaygroundState(search: string): PlaygroundState {
  const payload = clampChartPayload(
    parsePlaygroundInput(search, DEFAULT_PLAYGROUND_INPUT),
    parsePlaygroundOptions(search, DEFAULT_PLAYGROUND_OPTIONS),
  );

  return {
    input: payload.input,
    limited: payload.clamped,
    options: payload.settings,
    search,
  };
}

/**
 * The chart in the URL (`?input=…&options=…`). Read through Next's
 * `useSearchParams`, which already holds the destination query while a
 * client-side navigation from an example's playground link renders this page;
 * `window.location` still has the previous URL at that point (R2-001).
 * Render it inside a Suspense boundary: the page is statically generated.
 */
export function usePlaygroundState(): PlaygroundState {
  const search = useSearchParams().toString();

  return useMemo(() => readPlaygroundState(search), [search]);
}
