import type { Metadata } from "next";
import { Container, NotFoundPage } from "@pixxl-tools/components";
import { en } from "@pixxl-tools/components/locales/en";
import { SITE_ROUTES } from "../lib/siteConstants";
import messages from "../messages/en.json";

// The root template adds the site: "Page not found – simple-ascii-chart".
export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: en.notFoundPage.title,
};

/** The library's 404 ("Page not found", "Back to home") plus one site link. */
export default function NotFound() {
  return (
    <Container className="site-status-page" maxWidth="lg">
      <NotFoundPage
        secondaryLink={{
          href: SITE_ROUTES.documentation,
          label: messages.notFound.secondaryAction,
        }}
      />
    </Container>
  );
}
