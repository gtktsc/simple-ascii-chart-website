import {
  AnchorNav,
  ApiPropertyCard,
  CodeCard,
  DocumentationLayout,
  Heading,
  Link,
  PageSection,
  PublicPage,
  Stack,
  Text,
  TypeSignature,
  formatInlineCode,
  type AnchorNavItem,
} from "@pixxl-tools/components";
import type { GeneratedApiSurface } from "../app/generated/api-docs";
import { formatMessage } from "../lib/messages.mjs";
import { CODE_SNIPPET_HEIGHTS } from "../lib/siteConstants";
import messages from "../messages/en.json";
import VersionBreadcrumbs from "./VersionBreadcrumbs";

type SurfaceMessages =
  (typeof messages.documentation.surfaces)[keyof typeof messages.documentation.surfaces];

type OptionGroup = GeneratedApiSurface["optionGroups"][number];

const SECTION_IDS = {
  examples: "examples",
  exports: "public-exports",
  signature: "signature",
  types: "public-types",
} as const;

export function groupAnchor(name: string) {
  return name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

function exampleTitle(exampleId: string) {
  return messages.documentation.exampleTitles[
    exampleId as keyof typeof messages.documentation.exampleTitles
  ];
}

function sectionItems(surface: GeneratedApiSurface): AnchorNavItem[] {
  const items: AnchorNavItem[] = [
    {
      href: `#${SECTION_IDS.signature}`,
      id: SECTION_IDS.signature,
      label: messages.documentation.signature,
    },
    {
      href: `#${SECTION_IDS.examples}`,
      id: SECTION_IDS.examples,
      label: messages.documentation.examples,
    },
  ];

  if (surface.exports.length > 0) {
    items.push({
      href: `#${SECTION_IDS.exports}`,
      id: SECTION_IDS.exports,
      label: messages.documentation.publicExports,
    });
  }

  if (surface.typeReferences.length > 0) {
    items.push({
      href: `#${SECTION_IDS.types}`,
      id: SECTION_IDS.types,
      label: messages.documentation.publicTypes,
    });
  }

  return [
    ...items,
    ...surface.optionGroups.map((group) => ({
      href: `#${groupAnchor(group.name)}`,
      id: groupAnchor(group.name),
      label: group.name,
    })),
  ];
}

function RelatedExamples({ exampleIds }: { exampleIds: readonly string[] }) {
  return (
    <Text size="sm" tone="muted">
      {messages.documentation.relatedExamples}:{" "}
      {exampleIds.map((exampleId, index) => (
        <span key={exampleId}>
          {index > 0 ? ", " : null}
          <Link href={`#example-${exampleId}`}>{exampleTitle(exampleId)}</Link>
        </span>
      ))}
    </Text>
  );
}

function OptionGroupSection({ group }: { group: OptionGroup }) {
  const anchor = groupAnchor(group.name);

  return (
    <PageSection
      id={anchor}
      padding="sm"
      title={<code>{group.name}</code>}
      variant="section"
    >
      <Stack gap="md">
        <Text>{formatInlineCode(group.description)}</Text>
        <CodeCard
          code={`type ${group.name} = ${group.signature};`}
          language="ts"
          maxHeight={CODE_SNIPPET_HEIGHTS.documentationSource}
        />
        <Stack gap="sm">
          {group.options.map((option) => (
            <ApiPropertyCard
              description={option.description}
              id={`${anchor}-${option.anchor}`}
              key={`${group.name}.${option.key}`}
              name={option.key}
              required={option.required}
              type={option.typeSignature}
            >
              <RelatedExamples exampleIds={option.exampleIds} />
            </ApiPropertyCard>
          ))}
        </Stack>
      </Stack>
    </PageSection>
  );
}

export default function ApiDocumentationPage({
  copy,
  currentVersion,
  surface,
}: {
  copy: SurfaceMessages;
  currentVersion: string;
  surface: GeneratedApiSurface;
}) {
  return (
    <PublicPage
      breadcrumbs={
        <VersionBreadcrumbs
          currentLabel={copy.title}
          section="documentation"
          version={currentVersion}
        />
      }
      description={copy.description}
      title={formatMessage(messages.documentation.surfaceVersionTitle, {
        surface: copy.title,
        version: currentVersion,
      })}
    >
      <DocumentationLayout
        sidebar={
          <AnchorNav
            aria-label={messages.documentation.surfaceIndex}
            items={sectionItems(surface)}
            scrollSpy
          />
        }
      >
        <Stack className="site-sections" gap="none">
          <PageSection
            id={SECTION_IDS.signature}
            padding="sm"
            title={messages.documentation.signature}
            variant="section"
          >
            <TypeSignature copyable>{surface.signature}</TypeSignature>
          </PageSection>

          <PageSection
            id={SECTION_IDS.examples}
            padding="sm"
            title={messages.documentation.examples}
            variant="section"
          >
            <Stack gap="lg">
              {surface.examples.map((example) => (
                <Stack
                  className="site-doc-example"
                  gap="sm"
                  id={`example-${example.id}`}
                  key={example.id}
                >
                  <Heading as="h3" size="sm">
                    {exampleTitle(example.id)}
                  </Heading>
                  <CodeCard
                    code={example.code}
                    language="ts"
                    maxHeight={CODE_SNIPPET_HEIGHTS.documentationSource}
                    title={messages.documentation.source}
                  />
                  <CodeCard
                    code={example.output}
                    title={messages.documentation.output}
                    variant="terminal"
                  />
                </Stack>
              ))}
            </Stack>
          </PageSection>

          {surface.exports.length > 0 ? (
            <PageSection
              id={SECTION_IDS.exports}
              padding="sm"
              title={messages.documentation.publicExports}
              variant="section"
            >
              <Stack gap="lg">
                {surface.exports.map((exportDoc) => (
                  <Stack gap="sm" key={exportDoc.name}>
                    <Heading as="h3" size="sm">
                      <code>{exportDoc.name}</code>
                    </Heading>
                    <Text>{formatInlineCode(exportDoc.description)}</Text>
                    <CodeCard
                      code={exportDoc.signature}
                      language="ts"
                      maxHeight={CODE_SNIPPET_HEIGHTS.documentationSource}
                    />
                  </Stack>
                ))}
              </Stack>
            </PageSection>
          ) : null}

          {surface.typeReferences.length > 0 ? (
            <PageSection
              id={SECTION_IDS.types}
              padding="sm"
              title={messages.documentation.publicTypes}
              variant="section"
            >
              <Stack gap="lg">
                {surface.typeReferences.map((type) => (
                  <Stack gap="sm" key={type.name}>
                    <Heading as="h3" size="sm">
                      <code>{type.name}</code>
                    </Heading>
                    <Text>{formatInlineCode(type.description)}</Text>
                    <CodeCard
                      code={`type ${type.name} = ${type.signature};`}
                      language="ts"
                      maxHeight={CODE_SNIPPET_HEIGHTS.documentationSource}
                    />
                  </Stack>
                ))}
              </Stack>
            </PageSection>
          ) : null}

          {surface.optionGroups.map((group) => (
            <OptionGroupSection group={group} key={group.name} />
          ))}
        </Stack>
      </DocumentationLayout>
    </PublicPage>
  );
}
