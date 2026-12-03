import type { Metadata } from "next";
import { formatHomeTitle, formatPageTitle } from "@pixxl-tools/components/server";
import {
  PACKAGE_NAME,
  SITE_LOCALE,
  SITE_SOCIAL_IMAGE,
  SITE_TWITTER_HANDLE,
  SITE_URL,
} from "./siteConstants";
import messages from "../messages/en.json";

type BuildPageMetadataOptions = {
  description: string;
  index?: boolean;
  pathname: string;
  /**
   * The page's own name ("Usage"); the root layout's template adds the site
   * ("Usage – simple-ascii-chart"). Omit it on the landing page, which uses
   * the template default ("simple-ascii-chart – tagline").
   */
  title?: string;
};

const ensureLeadingSlash = (value: string) => {
  return value.startsWith("/") ? value : `/${value}`;
};

export const toCanonicalAbsoluteUrl = (pathname: string) => {
  return new URL(ensureLeadingSlash(pathname), SITE_URL).toString();
};

/** The full document title, for Open Graph and Twitter cards. */
const toRenderedTitle = (title: string | undefined) => {
  return title
    ? formatPageTitle(title, PACKAGE_NAME)
    : formatHomeTitle(PACKAGE_NAME, { tagline: messages.metadata.tagline });
};

export const buildPageMetadata = ({
  description,
  index = true,
  pathname,
  title,
}: BuildPageMetadataOptions): Metadata => {
  const canonicalPath = ensureLeadingSlash(pathname);
  const canonicalUrl = toCanonicalAbsoluteUrl(canonicalPath);
  const renderedTitle = toRenderedTitle(title);
  const socialImageUrl = toCanonicalAbsoluteUrl(SITE_SOCIAL_IMAGE.path);

  return {
    alternates: {
      canonical: canonicalPath,
    },
    description,
    openGraph: {
      description,
      images: [
        {
          alt: messages.metadata.socialImageAlt,
          height: SITE_SOCIAL_IMAGE.height,
          url: socialImageUrl,
          width: SITE_SOCIAL_IMAGE.width,
        },
      ],
      locale: SITE_LOCALE.replace("-", "_"),
      siteName: messages.metadata.applicationName,
      title: renderedTitle,
      type: "website",
      url: canonicalUrl,
    },
    robots: {
      follow: true,
      index,
    },
    ...(title ? { title } : {}),
    twitter: {
      card: "summary_large_image",
      creator: SITE_TWITTER_HANDLE,
      description,
      images: [socialImageUrl],
      site: SITE_TWITTER_HANDLE,
      title: renderedTitle,
    },
  };
};
