"use client";

import { Coordinates, Settings } from "simple-ascii-chart";
import dynamic from "next/dynamic";

const DynamicComponentWithNoSSR = dynamic(
  () => import("./DynamicEditablePlot"),
  { ssr: false }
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
