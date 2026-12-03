import type { Metadata } from "next";
import {
  ActionLink,
  BookOpenIcon,
  ChartLineIcon,
  CodeCard,
  CodeIcon,
  Container,
  FeatureGrid,
  GridIcon,
  Hero,
  LayersIcon,
  PageSection,
  ProjectCard,
  SimpleGrid,
  TerminalIcon,
} from "@pixxl-tools/components";
import AboutDemoImage from "../components/AboutDemoImage";
import JsonLd from "../components/JsonLd";
import VersionedPlaygroundLink from "../components/VersionedPlaygroundLink";
import {
  CLI_PACKAGE_NAME,
  CODE_SNIPPET_HEIGHTS,
  EXTERNAL_LINKS,
  PACKAGE_NAME,
  SITE_ROUTES,
} from "../lib/siteConstants";
import { buildPageMetadata } from "../lib/seoMetadata";
import {
  createSoftwareSourceCodeStructuredData,
  createWebSiteStructuredData,
} from "../lib/structuredData";
import messages from "../messages/en.json";

export const metadata: Metadata = buildPageMetadata({
  description: messages.home.description,
  pathname: SITE_ROUTES.home,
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
      <Hero
        // Not `primaryAction`: the playground link follows the visitor's
        // saved library version (client state) and must load a new document
        // for the playground's CSP, which a HeroAction object cannot express.
        actions={
          <>
            <VersionedPlaygroundLink tone="primary" variant="solid">
              {messages.home.primaryAction}
            </VersionedPlaygroundLink>
            <ActionLink href={SITE_ROUTES.usage} variant="outline">
              {messages.home.secondaryAction}
            </ActionLink>
          </>
        }
        eyebrow={messages.home.eyebrow}
        lead={messages.home.lead}
        media={<AboutDemoImage alt={messages.home.heroAlt} />}
        title={messages.home.title}
      />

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
