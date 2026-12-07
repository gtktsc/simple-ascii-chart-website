import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  PageSection,
  Prose,
  ProjectCard,
  PublicPage,
  SimpleGrid,
  Stack,
} from "@pixxl-tools/components";
import { API_DOCS_BY_VERSION } from "../../generated/api-docs";
import {
  DOCUMENTATION_VERSIONS,
  findDocumentationVersion,
  isHistoricalDocumentationVersion,
} from "../../../lib/documentationVersions.mjs";
import {
  documentationSurfaceRoute,
  documentationVersionRoute,
} from "../../../lib/siteConstants";
import { formatMessage } from "../../../lib/messages.mjs";
import { NOT_FOUND_METADATA, siteMetadata } from "../../../lib/seoMetadata";
import messages from "../../../messages/en.json";
import UnavailableSurfaceNotice from "../../../components/UnavailableSurfaceNotice";
import VersionBreadcrumbs from "../../../components/VersionBreadcrumbs";

type PageProps = { params: Promise<{ version: string }> };

const surfaceMessages = messages.documentation.surfaces;

export function generateStaticParams() {
  return DOCUMENTATION_VERSIONS.map(({ id }) => ({ version: id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { version } = await params;
  if (!findDocumentationVersion(version)) return NOT_FOUND_METADATA;

  return siteMetadata.page({
    description:
      messages.documentation.versions[
        version as keyof typeof messages.documentation.versions
      ].description,
    path: documentationVersionRoute(version),
    title: formatMessage(messages.documentation.versionTitle, { version }),
  });
}

export default async function DocumentationVersion({ params }: PageProps) {
  const { version } = await params;
  const versionDefinition = findDocumentationVersion(version);
  const surfaces = API_DOCS_BY_VERSION[version];
  if (!versionDefinition || !surfaces) notFound();
  const versionCopy =
    messages.documentation.versions[
      version as keyof typeof messages.documentation.versions
    ];
  const isHistorical = isHistoricalDocumentationVersion(version);

  return (
    <PublicPage
      breadcrumbs={
        <VersionBreadcrumbs section="documentation" version={version} />
      }
      description={versionCopy.description}
      title={formatMessage(messages.documentation.versionTitle, { version })}
    >
      <Suspense fallback={null}>
        <UnavailableSurfaceNotice version={version} />
      </Suspense>
      <Stack className="site-sections" gap="none">
        <Prose>
          <p>{messages.documentation.intro}</p>
          <p>
            {isHistorical
              ? messages.documentation.historicalGeneratedNotice
              : messages.documentation.generatedNotice}
          </p>
        </Prose>

        <PageSection
          id="guides"
          padding="sm"
          title={messages.documentation.browseTitle}
          variant="section"
        >
          <SimpleGrid minItemWidth="16rem">
            {surfaces.map((surface) => {
              const copy =
                isHistorical && surface.id === "reference"
                  ? messages.documentation.historicalSurfaces.reference
                  : surfaceMessages[surface.id as keyof typeof surfaceMessages];

              return (
                <ProjectCard
                  description={copy.description}
                  headingAs="h3"
                  href={documentationSurfaceRoute(version, surface.id)}
                  key={surface.id}
                  title={copy.title}
                />
              );
            })}
          </SimpleGrid>
        </PageSection>
      </Stack>
    </PublicPage>
  );
}
