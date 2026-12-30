import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/siteConstants";
import { siteMetadata } from "../lib/seoMetadata";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    host: SITE_URL,
    rules: {
      allow: "/",
      userAgent: "*",
    },
    sitemap: siteMetadata.url("/sitemap.xml"),
  };
}
