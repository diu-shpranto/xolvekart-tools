/**
 * Client-side list tools: email extraction, duplicate-line removal,
 * disposable-domain checking and domain normalization for MX lookup.
 * Pure functions (no network) so they are unit-testable and run fully
 * in the browser — pasted data never leaves the device for these.
 */

import { isDisposableDomain, parseEmail } from "./email-check";

/* ---------------- Email extractor ---------------- */

export const MAX_EXTRACTED = 10_000;

const EMAIL_IN_TEXT_RE =
  /[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+/g;

export interface ExtractResult {
  emails: string[];
  /** Every valid match found, before dedupe. */
  totalFound: number;
  duplicatesRemoved: number;
  truncated: boolean;
}

/**
 * Extract email addresses from free text. Matches are validated with
 * the same strict parser as the checkers, the domain is lowercased,
 * and (by default) duplicates are removed case-insensitively, keeping
 * the first occurrence.
 */
export function extractEmails(
  text: string,
  options: { dedupe?: boolean } = {},
): ExtractResult {
  const dedupe = options.dedupe ?? true;
  const matches = text.match(EMAIL_IN_TEXT_RE) ?? [];
  const seen = new Set<string>();
  const emails: string[] = [];
  let totalFound = 0;
  let duplicatesRemoved = 0;
  for (const match of matches) {
    // A sentence-final period can cling to the TLD ("mail me at a@b.com.").
    const candidate = match.replace(/\.+$/, "");
    const parsed = parseEmail(candidate);
    if (!parsed) continue;
    totalFound += 1;
    const normalized = `${parsed.local}@${parsed.domain}`;
    const key = normalized.toLowerCase();
    if (dedupe && seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(key);
    if (emails.length < MAX_EXTRACTED) emails.push(normalized);
  }
  return {
    emails,
    totalFound,
    duplicatesRemoved,
    truncated: totalFound - duplicatesRemoved > MAX_EXTRACTED,
  };
}

/* ---------------- Duplicate remover ---------------- */

export interface DedupeOptions {
  /** Trim leading/trailing whitespace before comparing (and output). */
  trim?: boolean;
  /** Treat "Rahim@x.com" and "rahim@x.com" as the same line. */
  caseInsensitive?: boolean;
  /** Drop empty lines from the output. */
  removeEmpty?: boolean;
}

export interface DedupeResult {
  lines: string[];
  totalLines: number;
  uniqueLines: number;
  duplicatesRemoved: number;
  emptyRemoved: number;
}

/** Remove duplicate lines, keeping the first occurrence and order. */
export function dedupeLines(input: string, options: DedupeOptions = {}): DedupeResult {
  const trim = options.trim ?? true;
  const caseInsensitive = options.caseInsensitive ?? false;
  const removeEmpty = options.removeEmpty ?? true;
  const rawLines = input === "" ? [] : input.split(/\r\n|\r|\n/);
  const seen = new Set<string>();
  const lines: string[] = [];
  let duplicatesRemoved = 0;
  let emptyRemoved = 0;
  for (const raw of rawLines) {
    const line = trim ? raw.trim() : raw;
    if (line.trim() === "") {
      if (removeEmpty) {
        emptyRemoved += 1;
        continue;
      }
      // Keeping empties: only the first empty line survives dedupe.
    }
    const key = caseInsensitive ? line.toLowerCase() : line;
    if (seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(key);
    lines.push(line);
  }
  return {
    lines,
    totalLines: rawLines.length,
    uniqueLines: lines.length,
    duplicatesRemoved,
    emptyRemoved,
  };
}

/* ---------------- Domain normalization (MX / disposable) ---------------- */

const DOMAIN_LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;

/** Strict domain syntax check (labels + alphabetic TLD of 2+). */
export function isValidDomain(domain: string): boolean {
  if (!domain || domain.length > 253 || !domain.includes(".")) return false;
  const labels = domain.split(".");
  for (const label of labels) {
    if (!label || label.length > 63 || !DOMAIN_LABEL_RE.test(label)) return false;
  }
  return /^[A-Za-z]{2,}$/.test(labels[labels.length - 1]);
}

/**
 * Normalize user input into a bare domain: accepts a domain, an email
 * address (domain part is taken), or a URL (protocol/path/port are
 * stripped). Returns null when nothing valid remains. "www." is kept —
 * MX records for a subdomain can differ from the root domain.
 */
export function normalizeDomainInput(raw: string): string | null {
  let value = raw.trim().toLowerCase();
  if (!value) return null;
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, ""); // protocol
  value = value.split(/[/?#]/)[0]; // path / query / fragment
  if (value.includes("@")) value = value.slice(value.lastIndexOf("@") + 1);
  value = value.split(":")[0]; // port
  value = value.replace(/\.+$/, ""); // trailing dot(s)
  if (/\s/.test(value)) return null;
  return isValidDomain(value) ? value : null;
}

/** Split bulk input (lines / commas / semicolons) into unique domains. */
export function parseBulkDomains(input: string, max = 50): {
  domains: string[];
  invalid: string[];
  duplicates: number;
  truncated: boolean;
} {
  const parts = input
    .split(/[\n\r,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const domains: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;
  for (const part of parts) {
    const domain = normalizeDomainInput(part);
    if (!domain) {
      invalid.push(part);
      continue;
    }
    if (seen.has(domain)) {
      duplicates += 1;
      continue;
    }
    seen.add(domain);
    domains.push(domain);
  }
  return {
    domains: domains.slice(0, max),
    invalid,
    duplicates,
    truncated: domains.length > max,
  };
}

/* ---------------- Disposable checker ---------------- */

export type DisposableStatus = "disposable" | "clean" | "invalid";

export interface DisposableEntry {
  /** What the user pasted (email or domain), trimmed. */
  input: string;
  domain: string;
  status: DisposableStatus;
}

export interface DisposableResult {
  entries: DisposableEntry[];
  disposable: DisposableEntry[];
  clean: DisposableEntry[];
  invalid: DisposableEntry[];
  duplicatesRemoved: number;
}

/**
 * Check pasted emails/domains against the known disposable-domain
 * list. Honest scope: "clean" only means the domain is not on the
 * built-in list — it is not a guarantee the address is permanent.
 */
export function checkDisposable(input: string, max = 500): DisposableResult {
  const parts = input
    .split(/[\n\r,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const entries: DisposableEntry[] = [];
  let duplicatesRemoved = 0;
  for (const part of parts) {
    const key = part.toLowerCase();
    if (seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(key);
    if (entries.length >= max) continue;
    const domain = normalizeDomainInput(part);
    if (!domain) {
      entries.push({ input: part, domain: "", status: "invalid" });
    } else {
      entries.push({
        input: part,
        domain,
        status: isDisposableDomain(domain) ? "disposable" : "clean",
      });
    }
  }
  return {
    entries,
    disposable: entries.filter((e) => e.status === "disposable"),
    clean: entries.filter((e) => e.status === "clean"),
    invalid: entries.filter((e) => e.status === "invalid"),
    duplicatesRemoved,
  };
}
