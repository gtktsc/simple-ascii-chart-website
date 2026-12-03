export const SHARED_COOKIE_DOMAIN = ".gtktsc.com";

/**
 * Cookie domain for preferences shared by every gtktsc.com site: set only
 * on gtktsc.com and its subdomains, so localhost and preview hosts keep
 * host-only cookies (a foreign domain would make the browser drop them).
 *
 * @param {string | undefined} hostname
 * @returns {string | undefined}
 */
export function getCookieDomain(hostname) {
  const host = (hostname ?? "").toLowerCase();
  const apex = SHARED_COOKIE_DOMAIN.slice(1);

  return host === apex || host.endsWith(SHARED_COOKIE_DOMAIN)
    ? SHARED_COOKIE_DOMAIN
    : undefined;
}
