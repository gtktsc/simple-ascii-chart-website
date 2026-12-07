"use client";

import { PublicPage, Text } from "@pixxl-tools/components";
import { Suspense } from "react";
import EditablePlot from "../../components/EditablePlot";
import { formatMessage } from "../../lib/messages.mjs";
import messages from "../../messages/en.json";
import { useDocumentPolicyGuard } from "./useDocumentPolicyGuard";
import { usePlaygroundState } from "./usePlaygroundState";

/** The editors for the chart in the URL; a new query starts them afresh. */
function PlaygroundEditors({ version }: { version: string }) {
  const { input, limited, options, search } = usePlaygroundState();

  return (
    <EditablePlot
      input={input}
      key={search}
      limited={limited}
      options={options}
      version={version}
    />
  );
}

export default function PlaygroundClient({ version }: { version: string }) {
  useDocumentPolicyGuard();

  return (
    <PublicPage
      description={messages.playground.description}
      title={formatMessage(messages.playground.versionTitle, { version })}
    >
      <Suspense fallback={<Text tone="muted">{messages.playground.loading}</Text>}>
        <PlaygroundEditors version={version} />
      </Suspense>
    </PublicPage>
  );
}
