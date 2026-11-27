import messages from "../messages/en.json" with { type: "json" };
import { API_ERROR_CODES, API_REQUEST_LIMITS } from "./apiConstants.mjs";
import { createJsonErrorResponse } from "./apiResponses.mjs";
import { getChartLimitMessageValues } from "./chartLimits.mjs";
import { formatMessage } from "./messages.mjs";

const JSON_CONTEXT_ERRORS = {
  INPUT: {
    code: API_ERROR_CODES.invalidInputJson,
    message: messages.api.errors.INVALID_INPUT_JSON,
  },
  SETTINGS: {
    code: API_ERROR_CODES.invalidSettingsJson,
    message: messages.api.errors.INVALID_SETTINGS_JSON,
  },
};

function parseJsonWithContext(rawValue, context) {
  try {
    return { value: JSON.parse(rawValue) };
  } catch {
    const error = JSON_CONTEXT_ERRORS[context];

    return {
      error: createJsonErrorResponse(400, error.code, error.message),
    };
  }
}

function createLimitError(status, code) {
  return {
    error: createJsonErrorResponse(
      status,
      code,
      formatMessage(messages.api.errors[code], getChartLimitMessageValues()),
    ),
  };
}

export function parseGetPayload(request) {
  const { search, searchParams } = new URL(request.url);

  if (search.length - 1 > API_REQUEST_LIMITS.maxQueryLength) {
    return createLimitError(400, API_ERROR_CODES.queryTooLong);
  }

  const inputRaw = searchParams.get("input");
  const settingsRaw = searchParams.get("settings");

  if (!inputRaw) {
    return {
      error: createJsonErrorResponse(
        400,
        API_ERROR_CODES.missingInput,
        messages.api.errors.MISSING_INPUT_QUERY,
      ),
    };
  }

  const inputResult = parseJsonWithContext(inputRaw, "INPUT");

  if (inputResult.error) {
    return inputResult;
  }

  if (!settingsRaw) {
    return { value: { input: inputResult.value, settings: undefined } };
  }

  const settingsResult = parseJsonWithContext(settingsRaw, "SETTINGS");

  if (settingsResult.error) {
    return settingsResult;
  }

  return {
    value: {
      input: inputResult.value,
      settings: settingsResult.value,
    },
  };
}

// Reads the body as a stream and stops as soon as it passes the limit, so a
// request without (or with a lying) content-length is never fully buffered.
export async function readLimitedBody(request, maxBytes) {
  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      return text + decoder.decode();
    }

    received += value.byteLength;

    if (received > maxBytes) {
      await reader.cancel();
      return null;
    }

    text += decoder.decode(value, { stream: true });
  }
}

export async function parsePostPayload(request) {
  const declaredLength = Number(request.headers.get("content-length"));

  if (declaredLength > API_REQUEST_LIMITS.maxBodyBytes) {
    return createLimitError(413, API_ERROR_CODES.payloadTooLarge);
  }

  const rawBody = await readLimitedBody(request, API_REQUEST_LIMITS.maxBodyBytes);

  if (rawBody === null) {
    return createLimitError(413, API_ERROR_CODES.payloadTooLarge);
  }

  let body;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return {
      error: createJsonErrorResponse(
        400,
        API_ERROR_CODES.invalidBodyJson,
        messages.api.errors.INVALID_BODY_JSON,
      ),
    };
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      error: createJsonErrorResponse(
        400,
        API_ERROR_CODES.invalidBody,
        messages.api.errors.INVALID_BODY,
      ),
    };
  }

  if (!("input" in body)) {
    return {
      error: createJsonErrorResponse(
        400,
        API_ERROR_CODES.missingInput,
        messages.api.errors.MISSING_INPUT_BODY,
      ),
    };
  }

  return {
    value: {
      input: body.input,
      settings: body.settings,
    },
  };
}
