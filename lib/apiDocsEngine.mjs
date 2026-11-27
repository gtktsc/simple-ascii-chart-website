/**
 * Library-agnostic generator engine for the API reference pages.
 *
 * It parses public `.d.ts` declarations (type aliases, interfaces, constants,
 * classes, and functions), attaches executable examples to every documented
 * option, validates the result, and writes the generated
 * `app/generated/api-docs.ts` module. Library-specific surfaces, examples,
 * coverage maps, and declaration paths live in `apiDocsConfig.mjs`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import messages from "../messages/en.json" with { type: "json" };

const engineDirectory = path.dirname(fileURLToPath(import.meta.url));
const ANSI_COLOR_SEQUENCE = /\u001b\[[0-9;]*m/g;
const DEFAULT_GENERATOR_SCRIPT = "scripts/generate-settings-docs.mjs";

export function findPackageRoot(packageName, fromDirectory = engineDirectory) {
  let current = fromDirectory;

  while (!fs.existsSync(path.join(current, "node_modules", packageName, "package.json"))) {
    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error(
        messages.generator.errors.missingPackageRoot.replace(
          "{packageName}",
          packageName,
        ),
      );
    }
    current = parent;
  }

  return path.join(current, "node_modules", packageName);
}

export function readPackageTypeDefinitions(
  packageName,
  relativePath = "dist/index.d.ts",
) {
  return fs.readFileSync(
    path.join(findPackageRoot(packageName), relativePath),
    "utf8",
  );
}

function createSourceFile(dtsContent) {
  return ts.createSourceFile(
    "index.d.ts",
    Array.isArray(dtsContent) ? dtsContent.join("\n") : dtsContent,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
}

// TypeScript only returns comment parts when a comment contains `{@link}`.
function jsDocPartText(part) {
  if (part.kind === ts.SyntaxKind.JSDocText) return part.text;
  const target = part.name?.getText() ?? "";
  if (part.text.startsWith("://")) return `${target}${part.text}`;
  return part.text.replace(/^\s*\|?\s*/, "") || `\`${target}\``;
}

function jsDocText(node) {
  const comments = ts
    .getJSDocCommentsAndTags(node)
    .filter((entry) => ts.isJSDoc(entry))
    .map((entry) => entry.comment)
    .filter(Boolean)
    .map((comment) =>
      typeof comment === "string"
        ? comment
        : comment.map(jsDocPartText).join(""),
    );

  return comments.join("\n").trim();
}

function propertyName(member, sourceFile) {
  if (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name))
    return member.name.text;
  return member.name.getText(sourceFile);
}

function memberTypeSignature(member, sourceFile) {
  if (ts.isMethodSignature(member)) {
    const typeParameters = member.typeParameters
      ? `<${member.typeParameters.map((parameter) => parameter.getText(sourceFile)).join(", ")}>`
      : "";
    const parameters = member.parameters
      .map((parameter) => parameter.getText(sourceFile))
      .join(", ");

    return `${typeParameters}(${parameters}) => ${member.type?.getText(sourceFile) ?? "unknown"}`;
  }

  return member.type?.getText(sourceFile) ?? "unknown";
}

function memberOptions(members, sourceFile) {
  return members
    .filter(
      (member) => ts.isPropertySignature(member) || ts.isMethodSignature(member),
    )
    .map((member) => ({
      key: propertyName(member, sourceFile),
      anchor: propertyName(member, sourceFile)
        .replace(/([A-Z])/g, "-$1")
        .toLowerCase(),
      typeSignature: memberTypeSignature(member, sourceFile),
      description: jsDocText(member),
      required: !member.questionToken,
    }));
}

function mergeOptions(options) {
  const merged = new Map();

  options.forEach((option) => {
    const current = merged.get(option.key);
    if (!current) {
      merged.set(option.key, option);
      return;
    }

    merged.set(option.key, {
      ...current,
      description: current.description || option.description,
      required: current.required && option.required,
      typeSignature:
        current.typeSignature === option.typeSignature
          ? current.typeSignature
          : `${current.typeSignature} | ${option.typeSignature}`,
    });
  });

  return [...merged.values()];
}

function collectInterfaceOptions(declaration, context, seen) {
  const ownOptions = memberOptions(declaration.members, context.sourceFile);
  const ownKeys = new Set(ownOptions.map(({ key }) => key));
  const inheritedOptions = (declaration.heritageClauses ?? [])
    .flatMap((clause) => clause.types)
    .flatMap((type) =>
      collectReferenceOptions(
        type.expression.getText(context.sourceFile),
        type.typeArguments,
        context,
        seen,
      ),
    )
    .filter(({ key }) => !ownKeys.has(key));

  return [...ownOptions, ...mergeOptions(inheritedOptions)];
}

function collectReferenceOptions(referenceName, typeArguments, context, seen) {
  if (["Readonly", "Partial"].includes(referenceName)) {
    return collectOptions(typeArguments?.[0], context, seen);
  }
  if (referenceName === "Omit") {
    const omitted = new Set(
      typeArguments?.[1]
        ? [
            ...typeArguments[1]
              .getText(context.sourceFile)
              .matchAll(/["']([^"']+)["']/g),
          ].map((match) => match[1])
        : [],
    );
    return collectOptions(typeArguments?.[0], context, seen).filter(
      ({ key }) => !omitted.has(key),
    );
  }
  if (seen.has(referenceName)) return [];
  const declaration = context.declarations.get(referenceName);
  if (!declaration) return [];
  const nextSeen = new Set([...seen, referenceName]);

  return ts.isInterfaceDeclaration(declaration)
    ? collectInterfaceOptions(declaration, context, nextSeen)
    : collectOptions(declaration.type, context, nextSeen);
}

function collectOptions(node, context, seen = new Set()) {
  if (!node) return [];
  if (ts.isParenthesizedTypeNode(node))
    return collectOptions(node.type, context, seen);
  if (ts.isTypeLiteralNode(node)) {
    return memberOptions(node.members, context.sourceFile);
  }
  if (ts.isUnionTypeNode(node) || ts.isIntersectionTypeNode(node)) {
    return mergeOptions(
      node.types.flatMap((type) => collectOptions(type, context, seen)),
    );
  }
  if (!ts.isTypeReferenceNode(node)) return [];

  return collectReferenceOptions(
    node.typeName.getText(context.sourceFile),
    node.typeArguments,
    context,
    seen,
  );
}

function interfaceSignature(declaration, sourceFile) {
  const body = `{${sourceFile.text.slice(
    declaration.members.pos,
    declaration.members.end,
  )}}`;
  const heritage = (declaration.heritageClauses ?? [])
    .flatMap((clause) => clause.types)
    .map((type) => type.getText(sourceFile));

  return [...heritage, body].join(" & ");
}

/**
 * Reads every `type` alias and `interface` declaration. Interfaces are
 * reported like aliases: `signature` is the equivalent type expression and
 * `options` include inherited members.
 */
export function parsePublicTypeDefinitions(dtsContent) {
  const sourceFile = createSourceFile(dtsContent);
  const declarations = new Map(
    sourceFile.statements
      .filter(
        (statement) =>
          ts.isTypeAliasDeclaration(statement) ||
          ts.isInterfaceDeclaration(statement),
      )
      .map((declaration) => [declaration.name.text, declaration]),
  );
  const context = { declarations, sourceFile };

  return Object.fromEntries(
    [...declarations].map(([name, declaration]) => {
      const isInterface = ts.isInterfaceDeclaration(declaration);

      return [
        name,
        {
          name,
          description: jsDocText(declaration),
          signature: isInterface
            ? interfaceSignature(declaration, sourceFile)
            : declaration.type.getText(sourceFile),
          options: isInterface
            ? collectInterfaceOptions(declaration, context, new Set([name]))
            : collectOptions(declaration.type, context),
        },
      ];
    }),
  );
}

function escapeRegExp(value) {
  return value.replace(/[$]/g, "\\$&");
}

function functionSignature(statement, sourceFile) {
  const start = statement.modifiers?.end ?? statement.getStart(sourceFile);

  return sourceFile.text.slice(start, statement.end).trim().replace(/;$/, "");
}

/**
 * Reads exported constants, classes, and functions (`declare function` and
 * `export function`). Overloads share one record whose signatures are joined
 * by newlines.
 */
export function parsePublicValueDefinitions(dtsContent) {
  const sourceFile = createSourceFile(dtsContent);
  const values = [];
  const functions = new Map();

  sourceFile.statements.forEach((statement) => {
    if (ts.isVariableStatement(statement)) {
      statement.declarationList.declarations.forEach((declaration) => {
        const name = declaration.name.getText(sourceFile);
        values.push({
          name,
          description: jsDocText(statement) || jsDocText(declaration),
          signature: declaration.getText(sourceFile),
        });
      });
    }
    if (ts.isClassDeclaration(statement) && statement.name) {
      values.push({
        name: statement.name.text,
        description: jsDocText(statement),
        signature: statement.getText(sourceFile),
      });
    }
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      const name = statement.name.text;
      const signature = functionSignature(statement, sourceFile);
      const overloaded = functions.get(name);

      if (overloaded) {
        overloaded.description ||= jsDocText(statement);
        overloaded.signature = `${overloaded.signature}\n${signature}`;
        return;
      }

      const value = { name, description: jsDocText(statement), signature };
      functions.set(name, value);
      values.push(value);
    }
  });

  const valuesByName = new Map(values.map((value) => [value.name, value]));

  sourceFile.statements
    .filter(ts.isExportDeclaration)
    .filter((statement) =>
      statement.exportClause
        ? ts.isNamedExports(statement.exportClause)
        : false,
    )
    .flatMap((statement) => statement.exportClause.elements)
    .forEach((specifier) => {
      const localName = (specifier.propertyName ?? specifier.name).text;
      const exportedName = specifier.name.text;
      const value = valuesByName.get(localName);

      if (!value || exportedName === localName) return;

      values.push({
        ...value,
        name: exportedName,
        signature: functions.has(localName)
          ? value.signature.replace(
              new RegExp(`^function ${escapeRegExp(localName)}(?=[<(])`, "gm"),
              `function ${exportedName}`,
            )
          : value.signature.replace(localName, exportedName),
      });
    });

  return Object.fromEntries(values.map((value) => [value.name, value]));
}

export function sanitizeOutput(output) {
  return output.replace(ANSI_COLOR_SEQUENCE, "");
}

function anchorFor(name) {
  return name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

export function validateApiDocs(
  surfaces,
  expectedSurfaceIds = surfaces.map(({ id }) => id),
) {
  const ids = surfaces.map(({ id }) => id);
  if (new Set(ids).size !== ids.length) {
    throw new Error(messages.generator.errors.duplicateSurfaceId);
  }
  if (ids.join("|") !== expectedSurfaceIds.join("|")) {
    throw new Error(
      messages.generator.errors.incompleteSurfaces.replace(
        "{ids}",
        ids.join(", "),
      ),
    );
  }

  surfaces.forEach((surface) => {
    const exampleIds = surface.examples.map(({ id }) => id);
    if (new Set(exampleIds).size !== exampleIds.length) {
      throw new Error(
        messages.generator.errors.duplicateExampleId.replace(
          "{id}",
          surface.id,
        ),
      );
    }

    const anchors = surface.optionGroups.map(({ name }) => anchorFor(name));
    if (new Set(anchors).size !== anchors.length) {
      throw new Error(
        messages.generator.errors.duplicateAnchor.replace("{id}", surface.id),
      );
    }

    const groupNames = new Set(surface.optionGroups.map(({ name }) => name));
    const knownPaths = new Set(
      surface.optionGroups.flatMap((group) =>
        group.options.map((option) => `${group.name}.${option.key}`),
      ),
    );
    const coveredPaths = new Set(
      surface.examples.flatMap(({ covers }) => covers),
    );

    coveredPaths.forEach((coveredPath) => {
      if (!knownPaths.has(coveredPath)) {
        throw new Error(
          messages.generator.errors.unknownCoveragePath.replace(
            "{path}",
            coveredPath,
          ),
        );
      }
    });
    knownPaths.forEach((knownPath) => {
      if (!coveredPaths.has(knownPath)) {
        throw new Error(
          messages.generator.errors.missingOptionExample.replace(
            "{path}",
            knownPath,
          ),
        );
      }
    });

    surface.optionGroups.forEach((group) => {
      if (!group.description) {
        throw new Error(
          messages.generator.errors.missingTypeDescription.replace(
            "{name}",
            group.name,
          ),
        );
      }
      if (group.options.length === 0) {
        throw new Error(
          messages.generator.errors.missingTypeOptions.replace(
            "{name}",
            group.name,
          ),
        );
      }
      group.options.forEach((option) => {
        if (!option.description) {
          throw new Error(
            messages.generator.errors.missingOptionDescription.replace(
              "{path}",
              `${group.name}.${option.key}`,
            ),
          );
        }
        if (option.exampleIds.length === 0) {
          throw new Error(
            messages.generator.errors.missingOptionExample.replace(
              "{path}",
              `${group.name}.${option.key}`,
            ),
          );
        }
      });
    });
    surface.examples.forEach((example) => {
      if (!example.code.trim() || !example.output.trim()) {
        throw new Error(
          messages.generator.errors.incompleteExample.replace(
            "{id}",
            example.id,
          ),
        );
      }
    });
    if (groupNames.size > 0 && surface.examples.length === 0) {
      throw new Error(
        messages.generator.errors.missingSurfaceExamples.replace(
          "{id}",
          surface.id,
        ),
      );
    }
    surface.exports.forEach((exportDoc) => {
      if (!exportDoc.description || !exportDoc.signature) {
        throw new Error(
          messages.generator.errors.missingExportDescription.replace(
            "{name}",
            exportDoc.name,
          ),
        );
      }
    });
  });
}

function requireType(types, name) {
  const type = types[name];
  if (!type) {
    throw new Error(
      messages.generator.errors.missingPublicType.replace("{name}", name),
    );
  }
  return type;
}

/**
 * Builds validated documentation surfaces from declarations and config.
 *
 * - `dtsContent`: one declaration file, or several joined for name lookup.
 * - `surfaces`: `{ id, signature, groups, references?, exports? }[]` where
 *   `groups` are option types that need example coverage, `references` are
 *   types shown by signature, and `exports` are public values or functions.
 * - `examples`: `{ id, surface, code, render?() | output }[]`.
 * - `coverage`: example id to the `Type.option` paths it exercises.
 */
export function buildApiDocs({ coverage, dtsContent, examples, surfaces }) {
  const types = parsePublicTypeDefinitions(dtsContent);
  const values = parsePublicValueDefinitions(dtsContent);
  const docs = surfaces.map(
    ({ exports: exportNames = [], groups, id, references = [], signature }) => {
      const surfaceExamples = examples
        .filter(({ surface }) => surface === id)
        .map(({ render, ...example }) => ({
          ...example,
          covers: coverage[example.id] ?? [],
          output: sanitizeOutput(render ? render() : example.output),
        }));

      return {
        id,
        signature,
        groups,
        optionGroups: groups.map((name) => {
          const type = requireType(types, name);
          return {
            ...type,
            options: type.options.map((option) => ({
              ...option,
              exampleIds: surfaceExamples
                .filter(({ covers }) =>
                  covers.includes(`${name}.${option.key}`),
                )
                .map(({ id }) => id),
            })),
          };
        }),
        typeReferences: references.map((name) => {
          const type = requireType(types, name);
          if (!type.description) {
            throw new Error(
              messages.generator.errors.missingTypeDescription.replace(
                "{name}",
                name,
              ),
            );
          }
          return {
            ...type,
            options: type.options.map((option) => ({
              ...option,
              exampleIds: [],
            })),
          };
        }),
        examples: surfaceExamples,
        exports: exportNames.map((name) => {
          const exportDoc = values[name];
          if (!exportDoc) {
            throw new Error(
              messages.generator.errors.missingPublicExport.replace(
                "{name}",
                name,
              ),
            );
          }
          return exportDoc;
        }),
      };
    },
  );

  validateApiDocs(
    docs,
    surfaces.map(({ id }) => id),
  );
  return docs;
}

export function renderApiDocsModule(
  docsByVersion,
  { generatorScript = DEFAULT_GENERATOR_SCRIPT } = {},
) {
  return `/* eslint-disable */
/* AUTO-GENERATED FILE. DO NOT EDIT. */
/* Generated by ${generatorScript} */

export type GeneratedOptionDoc = {
  key: string;
  anchor: string;
  typeSignature: string;
  description: string;
  required: boolean;
  exampleIds: string[];
};

export type GeneratedTypeReference = {
  name: string;
  description: string;
  signature: string;
  options: GeneratedOptionDoc[];
};

export type GeneratedExampleDoc = {
  id: string;
  surface: string;
  code: string;
  output: string;
  covers: string[];
};

export type GeneratedExportDoc = {
  name: string;
  description: string;
  signature: string;
};

export type GeneratedApiSurface = {
  id: string;
  signature: string;
  groups: string[];
  optionGroups: GeneratedTypeReference[];
  typeReferences: GeneratedTypeReference[];
  examples: GeneratedExampleDoc[];
  exports: GeneratedExportDoc[];
};

export const API_DOCS_BY_VERSION: Record<string, GeneratedApiSurface[]> = ${JSON.stringify(
    docsByVersion,
    null,
    2,
  )};
`;
}

/**
 * Writes `content` to `outputPath`, or in `check` mode reports whether the
 * committed file is missing or stale. Never throws for stale output so the
 * CLI can choose its exit code.
 */
export function syncGeneratedFile({ check = false, content, outputPath }) {
  if (check) {
    if (!fs.existsSync(outputPath)) {
      return {
        message: messages.generator.errors.missingGeneratedDocs.replace(
          "{path}",
          outputPath,
        ),
        ok: false,
      };
    }

    if (fs.readFileSync(outputPath, "utf8") !== content) {
      return { message: messages.generator.errors.staleGeneratedDocs, ok: false };
    }

    return { message: messages.generator.logs.docsCurrent, ok: true };
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, content, "utf8");
  return {
    message: messages.generator.logs.docsWritten.replace("{path}", outputPath),
    ok: true,
  };
}
