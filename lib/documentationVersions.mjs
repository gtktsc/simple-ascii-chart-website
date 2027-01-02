import { API_DOC_SURFACES } from "./apiDocsConstants.mjs";

export const LATEST_DOCUMENTATION_VERSION = "6.1.0";

/**
 * `kind: "latest"` is generated from the installed package; `kind: "historical"`
 * is served from the immutable snapshot in `docs/versions/{id}`.
 */
export const DOCUMENTATION_VERSIONS = [
  {
    id: LATEST_DOCUMENTATION_VERSION,
    kind: "latest",
    surfaces: API_DOC_SURFACES,
  },
  {
    id: "6.0.0",
    kind: "historical",
    surfaces: API_DOC_SURFACES,
  },
  {
    id: "5.4.0",
    kind: "historical",
    surfaces: ["plot", "reference"],
  },
];

export function findDocumentationVersion(version) {
  return DOCUMENTATION_VERSIONS.find(({ id }) => id === version);
}

export function isHistoricalDocumentationVersion(version) {
  return findDocumentationVersion(version)?.kind === "historical";
}

export function isDocumentationSurface(version, surface) {
  return findDocumentationVersion(version)?.surfaces.includes(surface) ?? false;
}

export function getLibraryVersionFromPathname(pathname) {
  const [section, version] = pathname.split("/").filter(Boolean);

  if (
    section !== "documentation" &&
    section !== "examples" &&
    section !== "playground"
  ) {
    return undefined;
  }

  return findDocumentationVersion(version)?.id;
}

/** Query key that names the guide a version switch could not open. */
export const UNAVAILABLE_SURFACE_PARAM = "unavailable";

/** The documentation guide on `pathname` that `version` does not have. */
export function getUnavailableSurface(pathname, version) {
  const [section, , surface] = pathname.split("/").filter(Boolean);

  return section === "documentation" &&
    surface &&
    !isDocumentationSurface(version, surface)
    ? surface
    : undefined;
}

/** The oldest documented version that has the guide (versions are newest first). */
export function firstVersionWithSurface(surface) {
  return DOCUMENTATION_VERSIONS.findLast(({ surfaces }) =>
    surfaces.includes(surface),
  )?.id;
}

/**
 * The same page in another version. A guide the version does not have
 * opens that version's index with `?unavailable={guide}`, which the index
 * explains instead of switching silently.
 */
export function routeForLibraryVersion(pathname, version) {
  const [section, , surface] = pathname.split("/").filter(Boolean);

  if (section === "documentation") {
    if (!surface) return `/documentation/${version}`;

    return getUnavailableSurface(pathname, version)
      ? `/documentation/${version}?${UNAVAILABLE_SURFACE_PARAM}=${encodeURIComponent(surface)}`
      : `/documentation/${version}/${surface}`;
  }

  if (section === "examples") return `/examples/${version}`;

  if (section === "playground") return `/playground/${version}`;

  return pathname;
}
