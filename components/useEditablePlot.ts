"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OnMount } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import type { Coordinates, Settings } from "simple-ascii-chart";
import { clampChartPayload } from "../lib/chartLimits.mjs";
import { LATEST_DOCUMENTATION_VERSION } from "../lib/documentationVersions.mjs";
import {
  getEditablePlotExecutionError,
  getEditablePlotRuntime,
  getEditablePlotValidationError,
  isEditablePlotPayload,
  renderEditableChart,
} from "../lib/editablePlot.mjs";

type EditorHandle = Parameters<OnMount>[0];
type PlotRuntime = ReturnType<typeof getEditablePlotRuntime>;

type UseEditablePlotOptions = {
  initiallyLimited?: boolean;
  input: Coordinates;
  options: Settings;
  version?: string;
};

// Editor code runs in this tab, so it gets the same size limits as the API;
// oversized charts are trimmed instead of freezing the page.
function renderLimitedChart(
  input: unknown,
  options: unknown,
  plotRuntime: PlotRuntime,
) {
  const payload = clampChartPayload(input, options);

  return {
    limited: payload.clamped,
    result: renderEditableChart(payload.input, payload.settings, plotRuntime),
  };
}

function identifyEditorInput(editor: EditorHandle, name: string) {
  const textarea = editor.getDomNode()?.querySelector("textarea");

  if (!textarea) {
    return;
  }

  textarea.id = name;
  textarea.name = name;
}

export function useEditablePlot({
  initiallyLimited = false,
  input,
  options,
  version = LATEST_DOCUMENTATION_VERSION,
}: UseEditablePlotOptions) {
  const inputEditorRef = useRef<EditorHandle | null>(null);
  const optionsEditorRef = useRef<EditorHandle | null>(null);
  const initialInputRef = useRef(input);
  const initialOptionsRef = useRef(options);
  const initiallyLimitedRef = useRef(initiallyLimited);
  const plotRuntime = getEditablePlotRuntime(version);

  const [output, setOutput] = useState(() => {
    const initial = renderLimitedChart(input, options, plotRuntime);

    return { ...initial, limited: initiallyLimited || initial.limited };
  });

  const setResult = useCallback((result: string) => {
    setOutput({ limited: false, result });
  }, []);

  const plot = useCallback((nextInput: unknown, nextOptions: unknown) => {
    setOutput(renderLimitedChart(nextInput, nextOptions, plotRuntime));
  }, [plotRuntime]);

  const runCode = useCallback(() => {
    try {
      const inputCode = inputEditorRef.current?.getValue() ?? "";
      const optionsCode = optionsEditorRef.current?.getValue() ?? "";

      const userInput = new Function(`${inputCode}; return input;`)();
      const userOptions = new Function(`${optionsCode}; return options;`)();

      if (isEditablePlotPayload(userInput, userOptions)) {
        plot(userInput, userOptions);
      } else {
        setResult(getEditablePlotValidationError());
      }
    } catch (error) {
      const errorMessage = getEditablePlotExecutionError(error);

      if (errorMessage) {
        setResult(errorMessage);
      }
    }
  }, [plot, setResult]);

  const formatEditor = useCallback(async (editor: EditorHandle | null) => {
    if (!editor) {
      return;
    }

    const action = editor.getAction("editor.action.formatDocument");
    await action?.run();
  }, []);

  const handleSaveShortcut = useCallback(
    (editor: EditorHandle) => {
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, async () => {
        await formatEditor(editor);
        runCode();
      });
    },
    [formatEditor, runCode],
  );

  const mountInputEditor = useCallback(
    (editor: EditorHandle) => {
      inputEditorRef.current = editor;
      identifyEditorInput(editor, "playground-input-code");
      handleSaveShortcut(editor);
    },
    [handleSaveShortcut],
  );

  const mountOptionsEditor = useCallback(
    (editor: EditorHandle) => {
      optionsEditorRef.current = editor;
      identifyEditorInput(editor, "playground-options-code");
      handleSaveShortcut(editor);
    },
    [handleSaveShortcut],
  );

  useEffect(() => {
    void formatEditor(inputEditorRef.current);
    void formatEditor(optionsEditorRef.current);
  }, [formatEditor]);

  useEffect(() => {
    const initial = renderLimitedChart(
      initialInputRef.current,
      initialOptionsRef.current,
      plotRuntime,
    );

    setOutput({
      ...initial,
      limited: initiallyLimitedRef.current || initial.limited,
    });
  }, [plotRuntime]);

  return {
    limited: output.limited,
    mountInputEditor,
    mountOptionsEditor,
    result: output.result,
    runCode,
  };
}
