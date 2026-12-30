import type { Metadata } from "next";
import {
  CodeCard,
  InstallCommand,
  Link,
  PageSection,
  Prose,
  PublicPage,
  Stack,
  Text,
  formatInlineCode,
} from "@pixxl-tools/components";
import {
  CLI_PACKAGE_NAME,
  EXTERNAL_LINKS,
  SITE_ROUTES,
} from "../../lib/siteConstants";
import { PACKAGE_MANAGERS } from "../../lib/packageManagers";
import VersionedInstallCommand from "../../components/VersionedInstallCommand";
import { siteMetadata } from "../../lib/seoMetadata";
import messages from "../../messages/en.json";

export const metadata: Metadata = siteMetadata.page({
  description: messages.usage.description,
  path: SITE_ROUTES.usage,
  title: messages.usage.title,
});

const { cli, install, library, snippets } = messages.usage;

export default function Usage() {
  return (
    <PublicPage
      description={messages.usage.description}
      title={messages.usage.title}
    >
      <Stack className="site-sections" gap="none">
        <Prose>
          <p>{messages.usage.intro}</p>
        </Prose>

        <PageSection id="installation" padding="sm" title={install.title} variant="section">
          <Stack gap="md">
            <Text>{install.intro}</Text>
            <VersionedInstallCommand label={install.label} />
          </Stack>
        </PageSection>

        <PageSection id="typescript-api" padding="sm" title={library.title} variant="section">
          <Stack gap="md">
            <Text>{formatInlineCode(library.intro)}</Text>
            <CodeCard
              code={snippets.libraryExample}
              label={`${library.title}: ${messages.common.source}`}
              language="ts"
            />
          </Stack>
        </PageSection>

        <PageSection id="cli" padding="sm" title={cli.title} variant="section">
          <Stack gap="md">
            <Text>
              {cli.introPrefix}{" "}
              {/* Opens in a new tab like the other external links; Link adds the notice. */}
              <Link href={EXTERNAL_LINKS.cliRepository} target="_blank">
                {cli.link}
              </Link>
              .
            </Text>
            <Text>{cli.install}</Text>
            <InstallCommand
              global
              label={install.label}
              managers={PACKAGE_MANAGERS}
              packages={CLI_PACKAGE_NAME}
            />
            <Text>{cli.render}</Text>
            <CodeCard
              code={snippets.cliExample}
              label={`${cli.title}: ${messages.common.source}`}
              language="bash"
            />
          </Stack>
        </PageSection>
      </Stack>
    </PublicPage>
  );
}
