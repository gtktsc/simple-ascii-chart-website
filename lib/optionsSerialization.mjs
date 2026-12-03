function isPlainObject(value) {
  return Object.prototype.toString.call(value) === "[object Object]";
}

function isValidIdentifier(key) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key);
}

function indent(depth, indentSize) {
  return " ".repeat(depth * indentSize);
}

/** Longest line the compact forms may produce (indentation included). */
const LINE_WIDTH = 72;

function isScalar(value) {
  return (
    value === null ||
    ["boolean", "number", "string", "undefined"].includes(typeof value)
  );
}

/** A value that may print on one line: scalars, and arrays/objects of them. */
function isFlat(value) {
  if (isScalar(value)) return true;
  if (Array.isArray(value)) return value.every(isScalar);
  if (isPlainObject(value)) return Object.values(value).every(isScalar);

  return false;
}

function objectKey(key) {
  return isValidIdentifier(key) ? key : JSON.stringify(key);
}

function definedEntries(value) {
  return Object.entries(value).filter(([, entryValue]) => entryValue !== undefined);
}

function stringifyScalar(value) {
  if (value === null) {
    return "null";
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "null";
  }

  return typeof value === "string" ? JSON.stringify(value) : String(value);
}

function inlineForm(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stringifyScalar).join(", ")}]`;
  }

  if (isPlainObject(value)) {
    const entries = definedEntries(value);

    return entries.length === 0
      ? "{}"
      : `{ ${entries.map(([key, entry]) => `${objectKey(key)}: ${stringifyScalar(entry)}`).join(", ")} }`;
  }

  return stringifyScalar(value);
}

/** Packs scalars onto as few lines as fit (long number series). */
function wrappedArray(values, depth, indentSize) {
  const lines = [];
  const prefix = indent(depth + 1, indentSize);
  let line = "";

  values.map(stringifyScalar).forEach((item) => {
    const next = line ? `${line}, ${item}` : item;

    if (line && prefix.length + next.length + 1 > LINE_WIDTH) {
      lines.push(`${prefix}${line},`);
      line = item;
    } else {
      line = next;
    }
  });
  lines.push(`${prefix}${line}`);

  return `[\n${lines.join("\n")}\n${indent(depth, indentSize)}]`;
}

function stringifyValue(value, depth, indentSize, usedWidth = 0) {
  if (typeof value === "function") {
    return value.toString();
  }

  if (isFlat(value)) {
    const inline = inlineForm(value);

    if (
      isScalar(value) ||
      indent(depth, indentSize).length + usedWidth + inline.length <= LINE_WIDTH
    ) {
      return inline;
    }

    if (Array.isArray(value)) {
      return wrappedArray(value, depth, indentSize);
    }
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return "[]";
    }

    const lines = value.map(
      (entry) => `${indent(depth + 1, indentSize)}${stringifyValue(entry, depth + 1, indentSize)}`
    );

    return `[
${lines.join(",\n")}
${indent(depth, indentSize)}]`;
  }

  if (isPlainObject(value)) {
    const entries = definedEntries(value);

    if (entries.length === 0) {
      return "{}";
    }

    const lines = entries.map(([key, entryValue]) => {
      const safeKey = objectKey(key);
      return `${indent(depth + 1, indentSize)}${safeKey}: ${stringifyValue(entryValue, depth + 1, indentSize, safeKey.length + 2)}`;
    });

    return `{
${lines.join(",\n")}
${indent(depth, indentSize)}}`;
  }

  return JSON.stringify(value);
}

/**
 * JavaScript source for a value, compact enough for documentation: scalar
 * arrays and small objects stay on one line (`[1, 2]`, `{ x: 1, y: 2 }`),
 * long scalar series wrap at 72 columns, and nested structures put one entry
 * per line, so a coordinate list reads one point per line (R2-030).
 */
export function toJavaScriptLiteral(value, indentSize = 2) {
  return stringifyValue(value, 0, indentSize);
}

function hasNonSerializableValue(value) {
  if (value === undefined) {
    return true;
  }

  if (value === null) {
    return false;
  }

  if (typeof value === "function" || typeof value === "bigint" || typeof value === "symbol") {
    return true;
  }

  if (typeof value === "number") {
    return !Number.isFinite(value);
  }

  if (typeof value === "string" || typeof value === "boolean") {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(hasNonSerializableValue);
  }

  if (isPlainObject(value)) {
    return Object.values(value).some(hasNonSerializableValue);
  }

  return true;
}

export function canSerializeForPlayground(value) {
  return !hasNonSerializableValue(value);
}

function encodeJsonQueryParam(value) {
  if (!canSerializeForPlayground(value)) {
    return null;
  }

  return encodeURIComponent(JSON.stringify(value));
}

export function buildPlaygroundHref(input, options, version) {
  const encodedInput = encodeJsonQueryParam(input);
  const encodedOptions = encodeJsonQueryParam(options);

  if (!encodedInput || !encodedOptions) {
    return null;
  }

  return `/playground/${version}?input=${encodedInput}&options=${encodedOptions}`;
}
