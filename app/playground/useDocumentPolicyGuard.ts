"use client";

import { useEffect } from "react";

const RELOADED_KEY = "playground-policy-reload";

/** Whether this document's Content Security Policy lets editor code run. */
export function canEvaluateEditorCode() {
  try {
    return new Function("return true")() === true;
  } catch {
    return false;
  }
}

/**
 * The playground's CSP is the only one with 'unsafe-eval' (R2-025). Links
 * into it load a new document; if a client-side navigation still lands here
 * under another page's policy, load the page once more so its own policy
 * applies (at most once per address, so a broken policy cannot loop).
 */
export function useDocumentPolicyGuard() {
  useEffect(() => {
    if (canEvaluateEditorCode()) return;

    try {
      if (sessionStorage.getItem(RELOADED_KEY) === window.location.href) return;
      sessionStorage.setItem(RELOADED_KEY, window.location.href);
    } catch {
      return;
    }

    window.location.reload();
  }, []);
}
