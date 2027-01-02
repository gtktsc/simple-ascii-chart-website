import outputs540 from "../../docs/versions/5.4.0/example-outputs.json";
import sources540 from "../../docs/versions/5.4.0/example-sources.json";
import outputs600 from "../../docs/versions/6.0.0/example-outputs.json";
import sources600 from "../../docs/versions/6.0.0/example-sources.json";
import type { ExampleId, ExampleMethod } from "./exampleTypes";

/** The 5.4.0 snapshot keeps input and options apart and has only `plot`. */
type HistoricalSource = {
  input?: string;
  method?: string;
  options?: string;
  source?: string;
};

type HistoricalSnapshot = {
  outputs: Record<string, string>;
  sources: Record<string, HistoricalSource>;
};

const HISTORICAL_SNAPSHOTS: Record<string, HistoricalSnapshot> = {
  "6.0.0": { outputs: outputs600, sources: sources600 },
  "5.4.0": { outputs: outputs540, sources: sources540 },
};

/** Recorded examples of a historical version, in page order. */
export function getHistoricalExamples(version: string) {
  const { outputs, sources } = HISTORICAL_SNAPSHOTS[version];

  return Object.entries(sources).map(([id, { input, method, options, source }]) => ({
    id: id as ExampleId,
    inputSource: input,
    method: (method ?? "plot") as ExampleMethod,
    optionsSource: options,
    output: outputs[id],
    source,
  }));
}
