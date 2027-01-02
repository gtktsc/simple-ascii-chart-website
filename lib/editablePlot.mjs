import chart from "simple-ascii-chart";
import chart540 from "simple-ascii-chart-5-4-0";
import chart600 from "simple-ascii-chart-6-0-0";
import process from "process";
import messages from "../messages/en.json" with { type: "json" };
import { LATEST_DOCUMENTATION_VERSION } from "./documentationVersions.mjs";
import { formatMessage } from "./messages.mjs";

/** Lets 6.0.0 run in a browser: it reads `process.stdout`. Later versions do not need it. */
export function withBrowserTerminalFallback(
  plotFn,
  input,
  options,
  environment = globalThis,
) {
  const hadProcess = Object.prototype.hasOwnProperty.call(environment, "process");
  const runtimeProcess = environment.process ?? {};
  const stdoutDescriptor = Object.getOwnPropertyDescriptor(
    runtimeProcess,
    "stdout",
  );
  const needsStdout = !runtimeProcess.stdout;

  if (!hadProcess) environment.process = runtimeProcess;
  if (needsStdout) {
    Object.defineProperty(runtimeProcess, "stdout", {
      configurable: true,
      value: {},
      writable: true,
    });
  }

  try {
    return plotFn(input, options);
  } finally {
    if (needsStdout) {
      if (stdoutDescriptor) {
        Object.defineProperty(runtimeProcess, "stdout", stdoutDescriptor);
      } else {
        delete runtimeProcess.stdout;
      }
    }

    if (!hadProcess) delete environment.process;
  }
}

const editablePlotRuntimes = Object.freeze({
  "5.4.0": chart540,
  "6.0.0": (input, options) =>
    withBrowserTerminalFallback(chart600, input, options, { process }),
  [LATEST_DOCUMENTATION_VERSION]: chart,
});

export const EDITABLE_PLOT_RUNTIME_VERSIONS = Object.freeze(
  Object.keys(editablePlotRuntimes),
);

export function getEditablePlotRuntime(version) {
  const runtime = editablePlotRuntimes[version];

  if (!runtime) {
    throw new Error(
      formatMessage(messages.playground.errors.unsupportedVersion, { version }),
    );
  }

  return runtime;
}

/**
 * Plots the chart: `{ chart }` on success, `{ error }` (a sentence for the
 * playground's error alert) when the library throws. Errors are never
 * returned as chart text, so they cannot pass for terminal output.
 */
export function renderEditableChart(input, options, plotFn = chart) {
  try {
    return { chart: plotFn(input, options) };
  } catch (error) {
    if (error instanceof Error) {
      return {
        error: formatMessage(messages.editablePlot.plottingError, {
          message: error.message,
        }),
      };
    }

    return { error: messages.editablePlot.unknownPlottingError };
  }
}

export function isEditablePlotPayload(input, options) {
  return (
    (Array.isArray(input) || typeof input === "object") &&
    typeof options === "object"
  );
}

export function getEditablePlotValidationError() {
  return messages.editablePlot.validationError;
}

export function getEditablePlotExecutionError(error) {
  if (error instanceof Error) {
    return formatMessage(messages.editablePlot.executionError, {
      message: error.message,
    });
  }

  return null;
}
