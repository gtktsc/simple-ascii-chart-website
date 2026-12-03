"use client";

import "@pixxl-tools/components/css/core.css";
import "@pixxl-tools/components/css/site.css";
import "@pixxl-tools/components/css/document.css";
import "./site.css";
import { Container, ErrorPage } from "@pixxl-tools/components";
import { SITE_ACCENT } from "../lib/siteConstants";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Last-resort boundary for errors in the root layout itself (SiteShell and its
 * header), which `app/error.tsx` cannot catch. It replaces the whole document,
 * so it renders its own <html> with the site accent and the library's English
 * texts.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html data-accent={SITE_ACCENT} lang="en">
      <body>
        <Container className="site-status-page">
          <ErrorPage error={error} reset={reset} />
        </Container>
      </body>
    </html>
  );
}
