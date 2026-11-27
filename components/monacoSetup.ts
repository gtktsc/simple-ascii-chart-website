"use client";

import { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";

// The playground editors use the JavaScript language, whose services run in
// the TypeScript worker; everything else (diffing, links, ...) uses the base
// editor worker. Both are bundled from `monaco-editor`, never fetched from a CDN.
const TYPESCRIPT_WORKER_LABELS = new Set(["javascript", "typescript"]);

export function createMonacoWorker(_workerId: string, label: string) {
  if (TYPESCRIPT_WORKER_LABELS.has(label)) {
    return new Worker(
      new URL("monaco-editor/language/typescript/ts.worker.js", import.meta.url),
      { name: label, type: "module" },
    );
  }

  return new Worker(
    new URL("monaco-editor/editor/editor.worker.js", import.meta.url),
    { name: label, type: "module" },
  );
}

export function configureMonaco(scope: typeof globalThis = globalThis) {
  scope.MonacoEnvironment = { getWorker: createMonacoWorker };
  // Hand @monaco-editor/react the bundled instance so its loader never injects
  // the default cdn.jsdelivr.net AMD loader script.
  loader.config({ monaco });
}

configureMonaco();
