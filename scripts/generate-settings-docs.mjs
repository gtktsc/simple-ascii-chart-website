import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateApiDocs } from "../lib/apiDocsConfig.mjs";
import {
  renderApiDocsModule,
  syncGeneratedFile,
} from "../lib/apiDocsEngine.mjs";
import { DOCUMENTATION_VERSIONS } from "../lib/documentationVersions.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsByVersion = Object.fromEntries(
  DOCUMENTATION_VERSIONS.map(({ id }) => [id, generateApiDocs({ version: id })]),
);
const { message, ok } = syncGeneratedFile({
  check: process.argv.includes("--check"),
  content: renderApiDocsModule(docsByVersion),
  outputPath: path.resolve(__dirname, "../app/generated/api-docs.ts"),
});

if (ok) {
  console.log(message);
} else {
  console.error(message);
  process.exitCode = 1;
}
