"use client";

import { InstallCommand } from "@pixxl-tools/components";
import { LATEST_DOCUMENTATION_VERSION } from "../lib/documentationVersions.mjs";
import { PACKAGE_MANAGERS } from "../lib/packageManagers";
import { PACKAGE_NAME } from "../lib/siteConstants";
import { usePersistentLibraryVersion } from "./usePersistentLibraryVersion";

/** `simple-ascii-chart` for the latest release, `simple-ascii-chart@<version>` for an older one. */
export function packageSpecForVersion(version: string) {
  return version === LATEST_DOCUMENTATION_VERSION
    ? PACKAGE_NAME
    : `${PACKAGE_NAME}@${version}`;
}

/**
 * The library install snippet for the version chosen in the header picker, so
 * an unversioned page never shows one version and installs another.
 */
export default function VersionedInstallCommand({ label }: { label: string }) {
  const { libraryVersion } = usePersistentLibraryVersion();

  return (
    <InstallCommand
      label={label}
      managers={PACKAGE_MANAGERS}
      packages={packageSpecForVersion(libraryVersion)}
    />
  );
}
