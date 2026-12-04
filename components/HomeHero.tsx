"use client";

import { Hero } from "@pixxl-tools/components";
import type { ReactNode } from "react";
import { SITE_ROUTES, playgroundVersionRoute } from "../lib/siteConstants";
import messages from "../messages/en.json";
import { usePersistentLibraryVersion } from "./usePersistentLibraryVersion";

/**
 * The home hero. Its playground action follows the library version chosen in
 * the header picker (client state) and reloads the document
 * (`reloadDocument`): only the playground's Content Security Policy allows
 * what its editors need, and a policy belongs to the document.
 */
export default function HomeHero({ media }: { media: ReactNode }) {
  const { libraryVersion } = usePersistentLibraryVersion();

  return (
    <Hero
      eyebrow={messages.home.eyebrow}
      lead={messages.home.lead}
      media={media}
      primaryAction={{
        href: playgroundVersionRoute(libraryVersion),
        label: messages.home.primaryAction,
        reloadDocument: true,
      }}
      secondaryAction={{
        href: SITE_ROUTES.usage,
        label: messages.home.secondaryAction,
      }}
      title={messages.home.title}
    />
  );
}
