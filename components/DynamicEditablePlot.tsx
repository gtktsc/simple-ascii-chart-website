"use client";

import Editor from "@monaco-editor/react";
import type { Coordinates, Settings } from "simple-ascii-chart";
import {
  Alert,
  Button,
  CodeCard,
  PlayIcon,
  Section,
  SimpleGrid,
  Stack,
  Text,
  formatInlineCode,
  useAnnouncement,
  useSitePreferences,
} from "@pixxl-tools/components";
import "./monacoSetup";
import {
  EDITOR_HEIGHT,
  EDITOR_LANGUAGE,
  INPUT_EDITOR_OPTIONS,
  OPTIONS_EDITOR_OPTIONS,
  editorTheme,
} from "./editablePlotConstants";
import { getChartLimitMessageValues } from "../lib/chartLimits.mjs";
import { formatMessage } from "../lib/messages.mjs";
import messages from "../messages/en.json";
import { useEditablePlot } from "./useEditablePlot";

type EditablePlotProps = {
  input: Coordinates;
  limited?: boolean;
  options: Settings;
  version: string;
};

const copy = messages.editablePlot;
/** Long enough for a run's state to settle, short enough to feel immediate. */
const RUN_STATUS_DELAY_MS = 150;

export default function EditablePlot({
  input,
  limited: initiallyLimited,
  options,
  version,
}: EditablePlotProps) {
  const {
    chart,
    error,
    limited,
    mountInputEditor,
    mountOptionsEditor,
    runCode,
    runCount,
    tabMovesFocus,
  } = useEditablePlot({ initiallyLimited, input, options, version });
  // On a phone the output sits below both editors, off-screen: say next to
  // Run what happened and where to look (politely, after every run).
  const runStatus = useAnnouncement(
    runCount === 0 ? null : error ? copy.runFailed : copy.runUpdated,
    { delay: RUN_STATUS_DELAY_MS, trigger: runCount },
  );
  const theme = editorTheme(useSitePreferences()?.resolvedTheme);

  return (
    <Stack gap="lg">
      {/* Run sits above the editors, so phones reach it without scrolling
          past them; the keyboard hints are hidden on touch-only screens. */}
      <div className="playground-toolbar">
        <div className="playground-run">
          <Button leading={<PlayIcon size="sm" />} onClick={runCode} tone="primary">
            {copy.runAction}
          </Button>
          <Text aria-live="polite" className="playground-run-status" size="sm" tone="muted">
            {runStatus}
          </Text>
        </div>
        <div className="playground-keyboard-hints">
          <Text size="sm" tone="muted">
            {copy.keyboardHint}
          </Text>
          <Text aria-live="polite" size="sm" tone="muted">
            {tabMovesFocus ? copy.tabMovesFocusHint : copy.tabIndentsHint}
          </Text>
        </div>
      </div>

      <SimpleGrid className="playground-editor-grid" minItemWidth="18rem">
        <Section
          className="playground-editor-section"
          description={formatInlineCode(copy.inputDescription)}
          title={messages.common.input}
          variant="soft"
        >
          <div className="playground-editor-shell">
            <Editor
              defaultLanguage={EDITOR_LANGUAGE}
              defaultValue={formatMessage(copy.templates.input, {
                input: JSON.stringify(input),
              })}
              height={EDITOR_HEIGHT}
              onMount={mountInputEditor}
              options={INPUT_EDITOR_OPTIONS}
              theme={theme}
              width="100%"
            />
          </div>
        </Section>

        <Section
          className="playground-editor-section"
          description={formatInlineCode(copy.optionsDescription)}
          title={messages.common.options}
          variant="soft"
        >
          <div className="playground-editor-shell">
            <Editor
              defaultLanguage={EDITOR_LANGUAGE}
              defaultValue={formatMessage(copy.templates.options, {
                options: JSON.stringify(options),
              })}
              height={EDITOR_HEIGHT}
              onMount={mountOptionsEditor}
              options={OPTIONS_EDITOR_OPTIONS}
              theme={theme}
              width="100%"
            />
          </div>
        </Section>
      </SimpleGrid>

      <section aria-label={messages.common.output} className="playground-output">
        <Stack gap="sm">
          {error ? (
            <Alert live tone="danger" title={copy.errorTitle}>
              {error}
            </Alert>
          ) : null}
          {limited && !error ? (
            <Alert live tone="warning">
              {formatMessage(copy.limitNotice, getChartLimitMessageValues())}
            </Alert>
          ) : null}
          {chart ? (
            <CodeCard
              className="playground-chart"
              code={chart}
              data-stale={error ? "true" : undefined}
              title={error ? copy.staleOutput : messages.common.output}
              variant="terminal"
            />
          ) : error ? null : (
            <Text tone="muted">{copy.emptyOutput}</Text>
          )}
        </Stack>
      </section>
    </Stack>
  );
}
