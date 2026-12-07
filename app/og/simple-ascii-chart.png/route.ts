import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  OG_CARD_SIZE,
  OgCard,
  loadOgCardFonts,
} from "@pixxl-tools/components/og";
import {
  PACKAGE_NAME,
  SITE_ACCENT,
  SITE_LOCALE,
} from "../../../lib/siteConstants";
import messages from "../../../messages/en.json";

// Rendered once at build time (SITE_SOCIAL_IMAGE.path).
export const dynamic = "force-static";

/**
 * The site's share image: the family OgCard (1200×630) with the app icon
 * (public/icon.svg), the package name, the home title and the green accent.
 */
export async function GET() {
  const [fonts, mark] = await Promise.all([
    // The library's bundled Geist Regular: the family font of every share image.
    loadOgCardFonts(),
    readFile(join(process.cwd(), "public", "icon.svg"), "utf8"),
  ]);

  return new ImageResponse(
    OgCard({
      accent: SITE_ACCENT,
      description: messages.home.eyebrow,
      locale: SITE_LOCALE,
      mark,
      siteName: PACKAGE_NAME,
      title: messages.home.title,
    }),
    { ...OG_CARD_SIZE, fonts },
  );
}
