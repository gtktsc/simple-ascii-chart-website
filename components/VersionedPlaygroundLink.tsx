"use client";

import type { ActionLinkProps } from "@pixxl-tools/components";
import { playgroundVersionRoute } from "../lib/siteConstants";
import PlaygroundActionLink from "./PlaygroundActionLink";
import { usePersistentLibraryVersion } from "./usePersistentLibraryVersion";

type VersionedPlaygroundLinkProps = Omit<ActionLinkProps, "asChild" | "href">;

/** Opens the playground of the library version the visitor last chose. */
export default function VersionedPlaygroundLink(
  props: VersionedPlaygroundLinkProps,
) {
  const { libraryVersion } = usePersistentLibraryVersion();

  return (
    <PlaygroundActionLink
      {...props}
      href={playgroundVersionRoute(libraryVersion)}
    />
  );
}
