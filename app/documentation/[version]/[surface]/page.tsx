import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiSurfaceReference, PublicPage } from "@pixxl-tools/components";
import VersionBreadcrumbs from "../../../../components/VersionBreadcrumbs";
import { API_DOCS_BY_VERSION } from "../../../generated/api-docs";
import {
  DOCUMENTATION_VERSIONS,
  findDocumentationVersion,
  isHistoricalDocumentationVersion,
} from "../../../../lib/documentationVersions.mjs";
import {
  CODE_SNIPPET_HEIGHTS,
  documentationSurfaceRoute,
} from "../../../../lib/siteConstants";
import { formatMessage } from "../../../../lib/messages.mjs";
import { NOT_FOUND_METADATA, siteMetadata } from "../../../../lib/seoMetadata";
import messages from "../../../../messages/en.json";

type PageProps = { params: Promise<{ surface: string; version: string }> };

const surfaceMessages = messages.documentation.surfaces;
const documentation = messages.documentation;

/** The site's catalog wording for the library's section headings. */
const REFERENCE_LABELS = {
  examples: documentation.examples,
  exports: documentation.publicExports,
  output: documentation.output,
  relatedExamples: documentation.relatedExamples,
  signature: documentation.signature,
  source: documentation.source,
  types: documentation.publicTypes,
};

/** Example code and declarations collapse past this height; output never does. */
const CODE_MAX_HEIGHT = {
  declaration: CODE_SNIPPET_HEIGHTS.documentationSource,
  source: CODE_SNIPPET_HEIGHTS.documentationSource,
};

function exampleTitle(exampleId: string) {
  return documentation.exampleTitles[
    exampleId as keyof typeof documentation.exampleTitles
  ];
}

function findSurface(version: string, id: string) {
  return API_DOCS_BY_VERSION[version]?.find((surface) => surface.id === id);
}

function surfaceCopy(version: string, id: string) {
  return isHistoricalDocumentationVersion(version) && id === "reference"
    ? messages.documentation.historicalSurfaces.reference
    : surfaceMessages[id as keyof typeof surfaceMessages];
}

export function generateStaticParams() {
  return DOCUMENTATION_VERSIONS.flatMap(({ id: version, surfaces }) =>
    surfaces.map((surface) => ({ surface, version })),
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { surface: id, version } = await params;
  const surface = findSurface(version, id);
  if (!surface) return NOT_FOUND_METADATA;
  const copy = surfaceCopy(version, id);

  return siteMetadata.page({
    description: copy.description,
    path: documentationSurfaceRoute(version, id),
    title: formatMessage(messages.documentation.surfaceVersionTitle, {
      surface: copy.title,
      version,
    }),
  });
}

export default async function DocumentationSurface({ params }: PageProps) {
  const { surface: id, version } = await params;
  const versionDefinition = findDocumentationVersion(version);
  const surface = findSurface(version, id);
  if (!versionDefinition || !surface) notFound();
  const copy = surfaceCopy(version, id);

  const title = formatMessage(documentation.surfaceVersionTitle, {
    surface: copy.title,
    version,
  });

  // Signature, examples, exports, types and option groups with a section
  // index: the library's ApiSurfaceReference over the generated surface.
  return (
    <PublicPage
      breadcrumbs={
        <VersionBreadcrumbs
          currentLabel={copy.title}
          section="documentation"
          version={version}
        />
      }
      description={copy.description}
      title={title}
    >
      <ApiSurfaceReference
        codeMaxHeight={CODE_MAX_HEIGHT}
        exampleTitle={exampleTitle}
        labels={REFERENCE_LABELS}
        navigationLabel={documentation.surfaceIndex}
        surface={surface}
      />
    </PublicPage>
  );
}
