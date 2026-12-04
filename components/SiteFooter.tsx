import { FooterBar, type FooterBarSource } from "@pixxl-tools/components/server";
import { EXTERNAL_LINKS } from "../lib/siteConstants";
import messages from "../messages/en.json";

/** The library and this website live in separate repositories. */
const FOOTER_SOURCES: FooterBarSource[] = [
  {
    external: true,
    href: EXTERNAL_LINKS.libraryRepository,
    label: messages.footer.librarySource,
  },
  {
    external: true,
    href: EXTERNAL_LINKS.websiteRepository,
    label: messages.footer.websiteSource,
  },
];

/**
 * The site footer (author, copyright, licence, source and support links),
 * rendered on the server. `year`: the copyright year, read by the root layout.
 */
export default function SiteFooter({ year }: { year: number }) {
  return (
    <FooterBar
      author={{ href: EXTERNAL_LINKS.author, name: messages.footer.author }}
      copyright={{ owner: messages.footer.author, year }}
      license={{
        href: EXTERNAL_LINKS.mitLicense,
        name: messages.footer.license,
      }}
      source={FOOTER_SOURCES}
      support={{ href: EXTERNAL_LINKS.support }}
    />
  );
}
