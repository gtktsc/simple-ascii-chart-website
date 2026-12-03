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
  PACKAGE_NAME,
  SITE_ROUTES,
} from "../../lib/siteConstants";
import { getChartLimitMessageValues } from "../../lib/chartLimits.mjs";
import { formatMessage } from "../../lib/messages.mjs";
import { PACKAGE_MANAGERS } from "../../lib/packageManagers";
import { buildPageMetadata } from "../../lib/seoMetadata";
import messages from "../../messages/en.json";

export const metadata: Metadata = buildPageMetadata({
  description: messages.usage.description,
  pathname: SITE_ROUTES.usage,
  title: messages.usage.title,
});

const { api, cli, install, library, snippets } = messages.usage;

export default function Usage() {
  const limitValues = getChartLimitMessageValues();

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
            <InstallCommand
              label={install.label}
              managers={PACKAGE_MANAGERS}
              packages={PACKAGE_NAME}
            />
          </Stack>
        </PageSection>

        <PageSection id="typescript-api" padding="sm" title={library.title} variant="section">
          <Stack gap="md">
            <Text>{formatInlineCode(library.intro)}</Text>
            <CodeCard code={snippets.libraryExample} language="ts" />
          </Stack>
        </PageSection>

        <PageSection id="cli" padding="sm" title={cli.title} variant="section">
          <Stack gap="md">
            <Text>
              {cli.introPrefix}{" "}
              <Link href={EXTERNAL_LINKS.cliRepository}>{cli.link}</Link>.
            </Text>
            <Text>{cli.install}</Text>
            <InstallCommand
              global
              label={install.label}
              managers={PACKAGE_MANAGERS}
              packages={CLI_PACKAGE_NAME}
            />
            <Text>{cli.render}</Text>
            <CodeCard code={snippets.cliExample} language="bash" />
          </Stack>
        </PageSection>

        <PageSection id="http-api" padding="sm" title={api.title} variant="section">
          <Stack gap="md">
            <Prose>
              <p>{formatInlineCode(api.intro)}</p>
              <ul>
                {api.fields.map((field) => (
                  <li key={field}>{formatInlineCode(field)}</li>
                ))}
              </ul>
            </Prose>
            <CodeCard
              code={snippets.apiGet}
              language="bash"
              title={api.getTitle}
            />
            <CodeCard
              code={snippets.apiPost}
              language="bash"
              title={api.postTitle}
            />
            <Text>{api.responseIntro}</Text>
            <CodeCard
              code={snippets.apiResponse}
              title={api.response}
              variant="terminal"
            />
            <Text>{formatInlineCode(api.errorResponse)}</Text>
            <Prose>
              <h3>{api.limitsTitle}</h3>
              <ul>
                {api.limits.map((limit) => (
                  <li key={limit}>{formatMessage(limit, limitValues)}</li>
                ))}
              </ul>
            </Prose>
          </Stack>
        </PageSection>
      </Stack>
    </PublicPage>
  );
}
