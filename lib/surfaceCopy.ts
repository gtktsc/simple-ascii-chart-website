import messages from "../messages/en.json";

type SurfaceCopy = { description: string; title: string };

const surfaces: Record<string, SurfaceCopy> = messages.documentation.surfaces;
const historicalSurfaces: Record<
  string,
  Record<string, SurfaceCopy> | undefined
> = messages.documentation.historicalSurfaces;

/** Title and description of a guide, with the wording of an old version where it differs. */
export function surfaceCopy(version: string, id: string): SurfaceCopy {
  return historicalSurfaces[version]?.[id] ?? surfaces[id];
}
