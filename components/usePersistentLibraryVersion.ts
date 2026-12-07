"use client";

import { createStorageStore, useStorageStore } from "@pixxl-tools/components";
import { useCallback } from "react";
import {
  LATEST_DOCUMENTATION_VERSION,
  findDocumentationVersion,
} from "../lib/documentationVersions.mjs";

/**
 * The reader's library version, remembered in localStorage. Unknown or
 * stale stored values read as the latest version; blocked storage keeps the
 * choice for this page view only.
 */
export const libraryVersionStore = createStorageStore<string>({
  defaultValue: LATEST_DOCUMENTATION_VERSION,
  key: "library-version",
  parse: (raw) => (findDocumentationVersion(raw) ? raw : undefined),
  serialize: (version) => version,
});

export function usePersistentLibraryVersion() {
  const [libraryVersion, storeLibraryVersion] =
    useStorageStore(libraryVersionStore);

  const setLibraryVersion = useCallback(
    (version: string) => {
      if (findDocumentationVersion(version)) storeLibraryVersion(version);
    },
    [storeLibraryVersion],
  );

  return { libraryVersion, setLibraryVersion };
}
