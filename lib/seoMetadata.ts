import { createSiteMetadata } from "@pixxl-tools/components/server";
import {
  PACKAGE_NAME,
  SITE_LOCALE,
  SITE_SOCIAL_IMAGE,
  SITE_TWITTER_HANDLE,
  SITE_URL,
} from "./siteConstants";
import messages from "../messages/en.json";

/**
 * Titles ("Usage – {package}", the landing page "{package} – tagline"),
 * canonical URLs, Open Graph and Twitter cards for every page.
 */
export const siteMetadata = createSiteMetadata({
  description: messages.metadata.description,
  image: {
    alt: messages.metadata.socialImageAlt,
    height: SITE_SOCIAL_IMAGE.height,
    url: SITE_SOCIAL_IMAGE.path,
    width: SITE_SOCIAL_IMAGE.width,
  },
  locale: SITE_LOCALE,
  siteName: PACKAGE_NAME,
  siteUrl: SITE_URL,
  tagline: messages.metadata.tagline,
  twitter: { creator: SITE_TWITTER_HANDLE, site: SITE_TWITTER_HANDLE },
});

/**
 * Metadata of every 404: the top-level not-found page and unknown params in a
 * dynamic segment (whose `generateMetadata` would otherwise inherit the home
 * title and `index, follow`).
 */
export const NOT_FOUND_METADATA = siteMetadata.notFound();
