// @vitest-environment node
import { describe, expect, test } from "vitest";
import {
  OG_CARD_FONT_FAMILY,
  OG_CARD_SIZE,
  loadOgCardFonts,
} from "@pixxl-tools/components/og";
import { GET, dynamic } from "../app/og/simple-ascii-chart.png/route";
import { SITE_SOCIAL_IMAGE } from "../lib/siteConstants";

describe("share image", () => {
  test("is the library OgCard as a static 1200×630 PNG at the metadata path", async () => {
    expect(SITE_SOCIAL_IMAGE).toEqual({
      ...OG_CARD_SIZE,
      path: "/og/simple-ascii-chart.png",
    });
    expect(dynamic).toBe("force-static");
    // The route renders with the library's bundled Geist Regular.
    const [font] = await loadOgCardFonts();
    expect(font).toMatchObject({ name: OG_CARD_FONT_FAMILY, weight: 400 });
    expect(font.data.byteLength).toBeGreaterThan(0);

    const response = await GET();
    expect(response.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await response.arrayBuffer());
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(OG_CARD_SIZE.width);
    expect(png.readUInt32BE(20)).toBe(OG_CARD_SIZE.height);
  });
});
