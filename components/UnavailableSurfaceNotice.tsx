"use client";

import { Alert } from "@pixxl-tools/components";
import { useSearchParams } from "next/navigation";
import {
  UNAVAILABLE_SURFACE_PARAM,
  firstVersionWithSurface,
  isDocumentationSurface,
} from "../lib/documentationVersions.mjs";
import { formatMessage } from "../lib/messages.mjs";
import messages from "../messages/en.json";

const surfaceMessages = messages.documentation.surfaces;

/**
 * Explains a version switch that could not keep the reader's guide (e.g.
 * heatmap from 6.0.0 to 5.4.0): the picker opens the version index with
 * `?unavailable=heatmap` (R2-061). Render inside a Suspense boundary.
 */
export default function UnavailableSurfaceNotice({ version }: { version: string }) {
  const surface = useSearchParams().get(UNAVAILABLE_SURFACE_PARAM);
  const since = surface ? firstVersionWithSurface(surface) : undefined;

  if (
    !surface ||
    !since ||
    !(surface in surfaceMessages) ||
    isDocumentationSurface(version, surface)
  ) {
    return null;
  }

  return (
    <Alert tone="info">
      {formatMessage(messages.documentation.unavailableSurface, {
        since,
        surface: surfaceMessages[surface as keyof typeof surfaceMessages].title,
        version,
      })}
    </Alert>
  );
}
