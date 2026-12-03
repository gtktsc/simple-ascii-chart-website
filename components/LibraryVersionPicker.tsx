"use client";

import { VersionPicker } from "@pixxl-tools/components";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  DOCUMENTATION_VERSIONS,
  LATEST_DOCUMENTATION_VERSION,
  getLibraryVersionFromPathname,
  routeForLibraryVersion,
} from "../lib/documentationVersions.mjs";
import messages from "../messages/en.json";
import { usePersistentLibraryVersion } from "./usePersistentLibraryVersion";

const VERSIONS = DOCUMENTATION_VERSIONS.map(({ id }) => id);

/**
 * Site-wide library version: on versioned pages it opens the same page in
 * the chosen version (playground query values are kept); elsewhere it only
 * saves the choice, which the version-aware links follow.
 */
export default function LibraryVersionPicker() {
  const pathname = usePathname();
  const router = useRouter();
  const { libraryVersion, setLibraryVersion } = usePersistentLibraryVersion();
  const routeVersion = getLibraryVersionFromPathname(pathname);

  useEffect(() => {
    if (routeVersion) setLibraryVersion(routeVersion);
  }, [routeVersion, setLibraryVersion]);

  return (
    <VersionPicker
      label={messages.documentation.versionLabel}
      latest={LATEST_DOCUMENTATION_VERSION}
      onValueChange={(version) => {
        setLibraryVersion(version);
        const route = routeForLibraryVersion(pathname, version);
        const search = pathname.startsWith("/playground/")
          ? window.location.search
          : "";
        if (route !== pathname) router.push(`${route}${search}`);
      }}
      showLatestBadge={false}
      value={routeVersion ?? libraryVersion}
      versions={VERSIONS}
    />
  );
}
