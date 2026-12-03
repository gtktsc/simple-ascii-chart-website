import type * as Monaco from "monaco-editor";
import messages from "../messages/en.json";

export const EDITOR_HEIGHT = "200px";
export const EDITOR_LANGUAGE = "javascript";

/** Monaco's built-in theme for the site's resolved light or dark theme. */
export function editorTheme(resolvedTheme: "dark" | "light" | undefined) {
  return resolvedTheme === "dark" ? "vs-dark" : "light";
}

/**
 * Shared editor options. `tabFocusMode` is not set here: useEditablePlot
 * applies it on mount and when Ctrl+M toggles it (Tab leaves the editor by
 * default, WCAG 2.1.2), so a re-render never resets it.
 */
export const EDITOR_OPTIONS: Monaco.editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  folding: false,
  fontSize: 14,
  glyphMargin: false,
  lineDecorationsWidth: 0,
  lineNumbers: "off",
  minimap: { enabled: false },
  overviewRulerLanes: 0,
  rulers: [],
  scrollbar: {
    vertical: "hidden",
  },
  wordWrap: "on",
};

/** Each editor has its own accessible name (Monaco's default is "Editor content"). */
export const INPUT_EDITOR_OPTIONS: Monaco.editor.IStandaloneEditorConstructionOptions = {
  ...EDITOR_OPTIONS,
  ariaLabel: messages.editablePlot.inputEditorLabel,
};

export const OPTIONS_EDITOR_OPTIONS: Monaco.editor.IStandaloneEditorConstructionOptions = {
  ...EDITOR_OPTIONS,
  ariaLabel: messages.editablePlot.optionsEditorLabel,
};
