import plot from "simple-ascii-chart";
import messages from "../messages/en.json" with { type: "json" };
import { formatMessage } from "./messages.mjs";
import { API_ERROR_CODES, GET_CACHE_HEADERS } from "./apiConstants.mjs";
import { parseGetPayload, parsePostPayload } from "./apiPayloads.mjs";
import {
  createJsonErrorResponse,
  createTextResponse,
} from "./apiResponses.mjs";
import { getChartLimitViolation } from "./chartLimits.mjs";

function renderChart(input, settings, successHeaders) {
  const violation = getChartLimitViolation(input, settings);

  if (violation) {
    return createJsonErrorResponse(400, violation.code, violation.message);
  }

  try {
    const result = plot(input, settings);

    return createTextResponse(result, successHeaders);
  } catch (error) {
    return createJsonErrorResponse(
      400,
      API_ERROR_CODES.invalidChartData,
      messages.api.errors.INVALID_CHART_DATA,
      error instanceof Error
        ? formatMessage(messages.api.errors.CHART_ERROR_DETAILS, {
            message: error.message,
          })
        : undefined,
    );
  }
}

export function handleGetChartRequest(request) {
  const parsed = parseGetPayload(request);

  if (parsed.error) {
    return parsed.error;
  }

  return renderChart(parsed.value.input, parsed.value.settings, GET_CACHE_HEADERS);
}

export async function handlePostChartRequest(request) {
  const parsed = await parsePostPayload(request);

  if (parsed.error) {
    return parsed.error;
  }

  return renderChart(parsed.value.input, parsed.value.settings);
}
