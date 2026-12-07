import type { Metadata } from "next";
import {
  BookOpenIcon,
  ChartLineIcon,
  CodeCard,
  CodeIcon,
  Container,
  FeatureGrid,
  GridIcon,
  InstallCommand,
  LayersIcon,
  PageSection,
  ProjectCard,
  SimpleGrid,
  Stack,
  TerminalIcon,
  Text,
} from "@pixxl-tools/components";
import { JsonLd } from "@pixxl-tools/components/server";
import AboutDemoImage from "../components/AboutDemoImage";
import HomeHero from "../components/HomeHero";
import VersionedInstallCommand from "../components/VersionedInstallCommand";
import { PACKAGE_MANAGERS } from "../lib/packageManagers";
import {
  CLI_PACKAGE_NAME,
  CODE_SNIPPET_HEIGHTS,
  EXTERNAL_LINKS,
  PACKAGE_NAME,
  SITE_ROUTES,
} from "../lib/siteConstants";
import { siteMetadata } from "../lib/seoMetadata";
import {
  createSoftwareSourceCodeStructuredData,
  createWebSiteStructuredData,
} from "../lib/structuredData";
import messages from "../messages/en.json";

export const metadata: Metadata = siteMetadata.page({
  description: messages.home.description,
  path: SITE_ROUTES.home,
});

const { features, resources } = messages.home;

const FEATURES = [
  { icon: <ChartLineIcon />, id: "charts", ...features.charts },
  { icon: <LayersIcon />, id: "series", ...features.series },
  { icon: <GridIcon />, id: "braille", ...features.braille },
  { icon: <CodeIcon />, id: "strings", ...features.strings },
  { icon: <TerminalIcon />, id: "cli", ...features.cli },
  { icon: <BookOpenIcon />, id: "versions", ...features.versions },
];

/** GitHub cards are titled with the repository path ("owner/name"). */
function repositoryName(url: string) {
  return new URL(url).pathname.slice(1);
}

const RESOURCES = [
  {
    href: EXTERNAL_LINKS.libraryPackage,
    title: PACKAGE_NAME,
    ...resources.libraryPackage,
  },
  {
    href: EXTERNAL_LINKS.libraryRepository,
    title: repositoryName(EXTERNAL_LINKS.libraryRepository),
    ...resources.libraryRepository,
  },
  {
    href: EXTERNAL_LINKS.cliPackage,
    title: CLI_PACKAGE_NAME,
    ...resources.cliPackage,
  },
  {
    href: EXTERNAL_LINKS.cliRepository,
    title: repositoryName(EXTERNAL_LINKS.cliRepository),
    ...resources.cliRepository,
  },
];

export default function Home() {
  const structuredData = [
    createWebSiteStructuredData(),
    createSoftwareSourceCodeStructuredData(),
  ];

  return (
    <Container className="site-home">
      <JsonLd data={structuredData} />
      <HomeHero media={<AboutDemoImage alt={messages.home.heroAlt} />} />

      <PageSection
        id="install"
        padding="sm"
        title={messages.home.install.title}
        variant="section"
      >
        <Stack gap="md">
          <Text>{messages.home.install.library}</Text>
          <VersionedInstallCommand label={messages.usage.install.label} />
          <Text>{messages.home.install.cli}</Text>
          <InstallCommand
            global
            label={messages.usage.install.label}
            managers={PACKAGE_MANAGERS}
            packages={CLI_PACKAGE_NAME}
          />
        </Stack>
      </PageSection>

      <PageSection
        padding="sm"
        title={messages.home.featuresTitle}
        variant="section"
      >
        <FeatureGrid items={FEATURES} variant="card" />
      </PageSection>

      <PageSection
        description={messages.home.demoDescription}
        padding="sm"
        title={messages.home.demoTitle}
        variant="section"
      >
        <CodeCard
          code={messages.home.demoCode}
          language="ts"
          maxHeight={CODE_SNIPPET_HEIGHTS.homeDemo}
          title={messages.home.demoCodeTitle}
        />
      </PageSection>

      <PageSection
        padding="sm"
        title={messages.home.resourcesTitle}
        variant="section"
      >
        <SimpleGrid minItemWidth="15rem">
          {RESOURCES.map((resource) => (
            <ProjectCard
              description={resource.description}
              external
              href={resource.href}
              key={resource.href}
              meta={resource.meta}
              title={resource.title}
            />
          ))}
        </SimpleGrid>
      </PageSection>

      <PageSection
        padding="sm"
        title={messages.home.projectArticle.title}
        variant="section"
      >
        <ProjectCard
          description={messages.home.projectArticle.description}
          href={EXTERNAL_LINKS.projectArticle}
          meta={messages.home.projectArticle.meta}
          title={messages.home.projectArticle.link}
        />
      </PageSection>
    </Container>
  );
}
