import {
  CodeCard,
  Heading,
  PlayIcon,
  SimpleGrid,
  Text,
} from "@pixxl-tools/components";
import PlaygroundActionLink from "../../components/PlaygroundActionLink";
import { CODE_SNIPPET_HEIGHTS } from "../../lib/siteConstants";
import messages from "../../messages/en.json";

type ExampleSectionProps = {
  id?: string;
  inputSource?: string;
  optionsSource?: string;
  output: string;
  playgroundHref?: string | null;
  showNotShareable?: boolean;
  source?: string;
  title: string;
};

/**
 * One example: its code (or input and options) and the chart it prints. The
 * code cards are named after the example ("{title}: Source"), so the copy
 * buttons and scrolling regions stay distinct on a page of examples.
 */
export default function ExampleSection({
  id,
  inputSource,
  optionsSource,
  output,
  playgroundHref,
  showNotShareable = false,
  source,
  title,
}: ExampleSectionProps) {
  return (
    <article className="site-example" id={id}>
      <div className="site-example-header">
        <Heading as="h3" size="sm">
          {title}
        </Heading>
        {playgroundHref ? (
          <PlaygroundActionLink href={playgroundHref} size="sm" variant="outline">
            <PlayIcon size="sm" />
            {messages.examples.openInPlayground}
          </PlaygroundActionLink>
        ) : null}
      </div>

      {source ? (
        <CodeCard
          code={source}
          label={`${title}: ${messages.common.source}`}
          language="ts"
          maxHeight={CODE_SNIPPET_HEIGHTS.examplesSource}
          title={messages.common.source}
        />
      ) : (
        <SimpleGrid className="site-example-sources" minItemWidth="16rem">
          <CodeCard
            code={inputSource ?? ""}
            label={`${title}: ${messages.common.input}`}
            language="js"
            maxHeight={CODE_SNIPPET_HEIGHTS.examplesSource}
            title={messages.common.input}
          />
          <CodeCard
            code={optionsSource ?? ""}
            label={`${title}: ${messages.common.options}`}
            language="js"
            maxHeight={CODE_SNIPPET_HEIGHTS.examplesSource}
            title={messages.common.options}
          />
        </SimpleGrid>
      )}

      <CodeCard
        code={output}
        label={`${title}: ${messages.common.output}`}
        maxHeight={CODE_SNIPPET_HEIGHTS.examplesOutput}
        title={messages.common.output}
        variant="terminal"
      />

      {showNotShareable ? (
        <Text size="sm" tone="muted">
          {messages.examples.notShareable}
        </Text>
      ) : null}
    </article>
  );
}
