import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AnchorNav,
  DocumentationLayout,
  PageSection,
  PublicPage,
  Stack,
} from "@pixxl-tools/components";
import historicalOutputs from "../../../docs/versions/5.4.0/example-outputs.json";
import historicalSources from "../../../docs/versions/5.4.0/example-sources.json";
import {
  DOCUMENTATION_VERSIONS,
  findDocumentationVersion,
  LATEST_DOCUMENTATION_VERSION,
} from "../../../lib/documentationVersions.mjs";
import { formatMessage } from "../../../lib/messages.mjs";
import { buildPlaygroundHref } from "../../../lib/optionsSerialization.mjs";
import { NOT_FOUND_METADATA, siteMetadata } from "../../../lib/seoMetadata";
import { examplesVersionRoute } from "../../../lib/siteConstants";
import messages from "../../../messages/en.json";
import ExampleSection from "../ExampleSection";
import {
  EXAMPLE_DEFINITIONS,
  getExampleSource,
  renderExample,
  type ExampleId,
  type ExampleMethod,
} from "../exampleData";
import VersionBreadcrumbs from "../../../components/VersionBreadcrumbs";

type PageProps = { params: Promise<{ version: string }> };

type ExampleView = {
  id: ExampleId;
  inputSource?: string;
  method: ExampleMethod;
  optionsSource?: string;
  output: string;
  playgroundHref: string | null;
  showNotShareable: boolean;
  source?: string;
};

/** Example groups in page order, titled like the documentation guides. */
const METHOD_GROUPS: readonly { method: ExampleMethod; surface: string }[] = [
  { method: "plot", surface: "plot" },
  { method: "renderChart", surface: "render-chart" },
  { method: "candlestick", surface: "candlestick" },
  { method: "heatmap", surface: "heatmap" },
  { method: "sparkline", surface: "sparkline" },
  { method: "histogram", surface: "histogram" },
];

function methodTitle(surface: string) {
  return messages.documentation.surfaces[
    surface as keyof typeof messages.documentation.surfaces
  ].title;
}

function methodAnchor(method: ExampleMethod) {
  return `${method.toLowerCase()}-examples`;
}

export function generateStaticParams() {
  return DOCUMENTATION_VERSIONS.map(({ id }) => ({ version: id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { version } = await params;
  if (!findDocumentationVersion(version)) return NOT_FOUND_METADATA;

  return siteMetadata.page({
    description:
      version === LATEST_DOCUMENTATION_VERSION
        ? messages.examples.description
        : formatMessage(messages.examples.historicalDescription, { version }),
    path: examplesVersionRoute(version),
    title: formatMessage(messages.examples.versionTitle, { version }),
  });
}

function latestExamples(version: string): ExampleView[] {
  return EXAMPLE_DEFINITIONS.map((example) => {
    const playgroundHref =
      example.method === "plot"
        ? buildPlaygroundHref(example.input, example.options, version)
        : null;

    return {
      id: example.id,
      method: example.method,
      output: renderExample(example),
      playgroundHref,
      showNotShareable: example.method === "plot" && !playgroundHref,
      source: getExampleSource(example),
    };
  });
}

function historicalExamples(version: string): ExampleView[] {
  return (
    Object.keys(historicalSources) as (keyof typeof historicalSources)[]
  ).map((id) => {
    const definition = EXAMPLE_DEFINITIONS.find((example) => example.id === id);
    const playgroundHref =
      definition?.method === "plot"
        ? buildPlaygroundHref(definition.input, definition.options, version)
        : null;

    return {
      id,
      inputSource: historicalSources[id].input,
      method: "plot",
      optionsSource: historicalSources[id].options,
      output: historicalOutputs[id],
      playgroundHref,
      showNotShareable: !playgroundHref,
    };
  });
}

export default async function VersionedExamples({ params }: PageProps) {
  const { version } = await params;
  if (!findDocumentationVersion(version)) notFound();
  const isLatest = version === LATEST_DOCUMENTATION_VERSION;
  const description = isLatest
    ? messages.examples.description
    : formatMessage(messages.examples.historicalDescription, { version });
  const examples = isLatest ? latestExamples(version) : historicalExamples(version);
  const groups = METHOD_GROUPS.map((group) => ({
    ...group,
    anchor: methodAnchor(group.method),
    examples: examples.filter((example) => example.method === group.method),
    title: methodTitle(group.surface),
  })).filter((group) => group.examples.length > 0);

  return (
    <PublicPage
      breadcrumbs={<VersionBreadcrumbs section="examples" version={version} />}
      description={description}
      title={formatMessage(messages.examples.versionTitle, { version })}
    >
      <DocumentationLayout
        sidebar={
          <AnchorNav
            aria-label={messages.documentation.surfaceIndex}
            items={groups.map((group) => ({
              href: `#${group.anchor}`,
              id: group.anchor,
              label: group.title,
            }))}
            scrollSpy
          />
        }
      >
        <Stack className="site-sections" gap="none">
          {groups.map((group) => (
            <PageSection
              id={group.anchor}
              key={group.method}
              padding="sm"
              title={<code>{group.title}</code>}
              variant="section"
            >
              <Stack gap="lg">
                {group.examples.map((example) => (
                  <ExampleSection
                    id={`example-${example.id}`}
                    inputSource={example.inputSource}
                    key={example.id}
                    optionsSource={example.optionsSource}
                    output={example.output}
                    playgroundHref={example.playgroundHref}
                    showNotShareable={example.showNotShareable}
                    source={example.source}
                    title={messages.examples.items[example.id]}
                  />
                ))}
              </Stack>
            </PageSection>
          ))}
        </Stack>
      </DocumentationLayout>
    </PublicPage>
  );
}
