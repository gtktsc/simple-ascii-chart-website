import type { MetadataRoute } from "next";
import { getThemeColors } from "@pixxl-tools/components/tokens";
import { SITE_ACCENT } from "../lib/siteConstants";
import messages from "../messages/en.json";

export default function manifest(): MetadataRoute.Manifest {
  const { background } = getThemeColors("light", SITE_ACCENT);

  return {
    background_color: background,
    description: messages.metadata.description,
    display: "standalone",
    icons: [
      {
        sizes: "192x192",
        src: "/android-chrome-192x192.png",
        type: "image/png",
      },
      {
        sizes: "512x512",
        src: "/android-chrome-512x512.png",
        type: "image/png",
      },
    ],
    name: messages.metadata.applicationName,
    short_name: messages.metadata.manifestShortName,
    start_url: "/",
    theme_color: background,
  };
}
