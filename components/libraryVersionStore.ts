import {
  LATEST_DOCUMENTATION_VERSION,
  findDocumentationVersion,
} from "../lib/documentationVersions.mjs";

export const LIBRARY_VERSION_STORAGE_KEY = "library-version";

const listeners = new Set<() => void>();
let currentLibraryVersion = LATEST_DOCUMENTATION_VERSION;

export const isLibraryVersion = (
  value: string | null | undefined,
): value is string =>
  Boolean(value && findDocumentationVersion(value));

/**
 * Storage can throw (site data blocked: SecurityError; quota exceeded). The
 * version choice is a convenience, so a failure falls back to the latest
 * version instead of crashing the root layout.
 */
const readStoredVersion = () => {
  try {
    return localStorage.getItem(LIBRARY_VERSION_STORAGE_KEY);
  } catch {
    return null;
  }
};

const storeVersion = (version: string) => {
  try {
    localStorage.setItem(LIBRARY_VERSION_STORAGE_KEY, version);
  } catch {
    // Not persisted; the choice still applies to this page view.
  }
};

export const readPreferredLibraryVersion = () => {
  const storedVersion = readStoredVersion();

  return isLibraryVersion(storedVersion)
    ? storedVersion
    : LATEST_DOCUMENTATION_VERSION;
};

const emitLibraryVersionChange = () => {
  listeners.forEach((listener) => listener());
};

export const subscribeToLibraryVersion = (listener: () => void) => {
  listeners.add(listener);

  return () => listeners.delete(listener);
};

export const getLibraryVersionSnapshot = () => currentLibraryVersion;

export const getServerLibraryVersionSnapshot = () =>
  LATEST_DOCUMENTATION_VERSION;

export const applyLibraryVersion = (version: string, persist = false) => {
  if (!isLibraryVersion(version)) return;

  currentLibraryVersion = version;

  if (persist) {
    storeVersion(version);
  }

  emitLibraryVersionChange();
};
