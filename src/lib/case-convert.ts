/**
 * Text case conversion. Pure functions, run fully in the browser.
 * Latin-script oriented for identifier cases; upper/lower/title/sentence
 * also work on any script with case (Bangla has no letter case).
 */

export type CaseKind =
  | "upper"
  | "lower"
  | "title"
  | "sentence"
  | "camel"
  | "pascal"
  | "snake"
  | "kebab";

export const CASE_KINDS: readonly CaseKind[] = [
  "upper",
  "lower",
  "title",
  "sentence",
  "camel",
  "pascal",
  "snake",
  "kebab",
];

/**
 * Split text into words for identifier cases: handles spaces, hyphens,
 * underscores, dots and camelCase humps ("myHTTPServer" -> my, HTTP, Server).
 */
export function splitWords(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function convertCase(text: string, kind: CaseKind): string {
  switch (kind) {
    case "upper":
      return text.toUpperCase();
    case "lower":
      return text.toLowerCase();
    case "title":
      return text
        .toLowerCase()
        .replace(/(^|[\s\-_/("'])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
    case "sentence":
      return text
        .toLowerCase()
        .replace(/(^\s*\p{L}|[.!?।]\s+\p{L})/gu, (m) => m.toUpperCase());
    case "camel": {
      const words = splitWords(text);
      return words
        .map((w, i) => (i === 0 ? w.toLowerCase() : capitalize(w)))
        .join("");
    }
    case "pascal":
      return splitWords(text).map(capitalize).join("");
    case "snake":
      return splitWords(text).map((w) => w.toLowerCase()).join("_");
    case "kebab":
      return splitWords(text).map((w) => w.toLowerCase()).join("-");
  }
}

export function convertAllCases(text: string): Record<CaseKind, string> {
  return Object.fromEntries(
    CASE_KINDS.map((kind) => [kind, convertCase(text, kind)]),
  ) as Record<CaseKind, string>;
}
