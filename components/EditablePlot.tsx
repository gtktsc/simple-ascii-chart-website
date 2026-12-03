"use client";

import { Text } from "@pixxl-tools/components";
import { Coordinates, Settings } from "simple-ascii-chart";
import dynamic from "next/dynamic";
import messages from "../messages/en.json";

// Monaco only runs in the browser; the page shows a loading line meanwhile.
const DynamicComponentWithNoSSR = dynamic(
  () => import("./DynamicEditablePlot"),
  {
    loading: () => <Text tone="muted">{messages.playground.loading}</Text>,
    ssr: false,
  }
);

type EditablePlotProps = {
  input: Coordinates;
  limited?: boolean;
  options: Settings;
  version: string;
};

export default function EditablePlot({
  input,
  limited,
  options,
  version,
}: EditablePlotProps) {
  return (
    <DynamicComponentWithNoSSR
      input={input}
      limited={limited}
      options={options}
      version={version}
    />
  );
}
