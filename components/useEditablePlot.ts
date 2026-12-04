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

export type EditablePlotOutput = {
  /** The last chart that rendered; kept (and shown dimmed) after an error. */
  chart: string;
  /** Why the latest run did not plot, or null when it did. */
  error: string | null;
  /** The latest chart was trimmed to the playground limits. */
  limited: boolean;
};

/**
 * Ctrl+M switches what Tab does inside the editors, on every platform.
 * Ctrl+Shift+M is Monaco's own macOS binding for the same toggle; both are
 * bound here so the editors and the visible hint never disagree.
 */
export const TAB_FOCUS_SHORTCUTS = [
  monaco.KeyMod.WinCtrl | monaco.KeyCode.KeyM,
  monaco.KeyMod.WinCtrl | monaco.KeyMod.Shift | monaco.KeyCode.KeyM,
] as const;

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
    rendered: renderEditableChart(payload.input, payload.settings, plotRuntime),
  };
}

/** Applies a run: a chart replaces the output, an error keeps the last chart. */
function nextOutput(
  previous: EditablePlotOutput,
  { limited, rendered }: ReturnType<typeof renderLimitedChart>,
): EditablePlotOutput {
  if (rendered.error !== undefined) {
    return { ...previous, error: rendered.error };
  }

  return { chart: rendered.chart ?? "", error: null, limited };
}

function initialOutput(
  input: unknown,
  options: unknown,
  plotRuntime: PlotRuntime,
  initiallyLimited: boolean,
): EditablePlotOutput {
  const run = renderLimitedChart(input, options, plotRuntime);
  const output = nextOutput({ chart: "", error: null, limited: false }, run);

  return { ...output, limited: initiallyLimited || output.limited };
}

function identifyEditorInput(editor: EditorHandle, name: string) {
  const textarea = editor.getDomNode()?.querySelector("textarea");

  if (!textarea) {
    return;
  }

  textarea.id = name;
  textarea.name = name;
}

/**
 * On touch devices Monaco adds an unlabelled `textarea.iPadShowKeyboard` overlay whose only job
 * is to forward a tap or focus to the editor's own input (already named by
 * identifyEditorInput). Keep it tappable, but out of the tab order and the accessibility tree,
 * so assistive tech meets one named input per editor. Monaco may add it after mount (and
 * re-adds it when the read-only option changes), hence the observer.
 */
export function hideShowKeyboardWidget(
  editor: Pick<EditorHandle, "getDomNode"> & Partial<Pick<EditorHandle, "onDidDispose">>,
) {
  const root = editor.getDomNode();

  if (!root) {
    return;
  }

  const hide = () => {
    root.querySelectorAll<HTMLTextAreaElement>("textarea.iPadShowKeyboard").forEach((widget) => {
      widget.setAttribute("aria-hidden", "true");
      widget.tabIndex = -1;
    });
  };

  hide();

  if (typeof MutationObserver === "undefined") {
    return;
  }

  const observer = new MutationObserver(hide);
  observer.observe(root, { childList: true, subtree: true });
  editor.onDidDispose?.(() => observer.disconnect());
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
  // WCAG 2.1.2: Tab leaves the editors by default; Ctrl+M makes it indent.
  // Applied with `updateOptions`, never through the `options` prop, so a
  // re-render cannot reset the reader's choice.
  const [tabMovesFocus, setTabMovesFocus] = useState(true);
  const tabMovesFocusRef = useRef(tabMovesFocus);

  const [output, setOutput] = useState(() =>
    initialOutput(input, options, plotRuntime, initiallyLimited),
  );
  // Counts the reader's runs (button or Cmd/Ctrl+S), so the status next to Run
  // speaks after every run, even when the result text repeats.
  const [runCount, setRunCount] = useState(0);

  const showError = useCallback((error: string) => {
    setOutput((previous) => ({ ...previous, error }));
  }, []);

  const plot = useCallback((nextInput: unknown, nextOptions: unknown) => {
    const run = renderLimitedChart(nextInput, nextOptions, plotRuntime);
    setOutput((previous) => nextOutput(previous, run));
  }, [plotRuntime]);

  const runCode = useCallback(() => {
    setRunCount((count) => count + 1);

    try {
      const inputCode = inputEditorRef.current?.getValue() ?? "";
      const optionsCode = optionsEditorRef.current?.getValue() ?? "";

      const userInput = new Function(`${inputCode}; return input;`)();
      const userOptions = new Function(`${optionsCode}; return options;`)();

      if (isEditablePlotPayload(userInput, userOptions)) {
        plot(userInput, userOptions);
      } else {
        showError(getEditablePlotValidationError());
      }
    } catch (error) {
      const errorMessage = getEditablePlotExecutionError(error);

      if (errorMessage) {
        showError(errorMessage);
      }
    }
  }, [plot, showError]);

  const toggleTabFocus = useCallback(() => {
    setTabMovesFocus((current) => !current);
  }, []);

  const formatEditor = useCallback(async (editor: EditorHandle | null) => {
    if (!editor) {
      return;
    }

    const action = editor.getAction("editor.action.formatDocument");
    await action?.run();
  }, []);

  const addEditorCommands = useCallback(
    (editor: EditorHandle) => {
      editor.updateOptions({ tabFocusMode: tabMovesFocusRef.current });
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, async () => {
        await formatEditor(editor);
        runCode();
      });
      TAB_FOCUS_SHORTCUTS.forEach((shortcut) => {
        editor.addCommand(shortcut, toggleTabFocus);
      });
    },
    [formatEditor, runCode, toggleTabFocus],
  );

  const mountInputEditor = useCallback(
    (editor: EditorHandle) => {
      inputEditorRef.current = editor;
      identifyEditorInput(editor, "playground-input-code");
      hideShowKeyboardWidget(editor);
      addEditorCommands(editor);
    },
    [addEditorCommands],
  );

  const mountOptionsEditor = useCallback(
    (editor: EditorHandle) => {
      optionsEditorRef.current = editor;
      identifyEditorInput(editor, "playground-options-code");
      hideShowKeyboardWidget(editor);
      addEditorCommands(editor);
    },
    [addEditorCommands],
  );

  useEffect(() => {
    void formatEditor(inputEditorRef.current);
    void formatEditor(optionsEditorRef.current);
  }, [formatEditor]);

  useEffect(() => {
    tabMovesFocusRef.current = tabMovesFocus;
    inputEditorRef.current?.updateOptions({ tabFocusMode: tabMovesFocus });
    optionsEditorRef.current?.updateOptions({ tabFocusMode: tabMovesFocus });
  }, [tabMovesFocus]);

  useEffect(() => {
    setOutput(
      initialOutput(
        initialInputRef.current,
        initialOptionsRef.current,
        plotRuntime,
        initiallyLimitedRef.current,
      ),
    );
  }, [plotRuntime]);

  return {
    chart: output.chart,
    error: output.error,
    limited: output.limited,
    mountInputEditor,
    mountOptionsEditor,
    runCode,
    runCount,
    tabMovesFocus,
  };
}
