/**
 * Email / Gmail checker — honest checks only.
 *
 * What this CAN tell: address syntax is valid, the domain publishes MX
 * (mail server) records, the domain is a known disposable provider, the
 * local part is a role address, the domain is Gmail/Googlemail.
 *
 * What this CANNOT tell: whether a Gmail account exists, is disabled, or
 * needs verification. Google does not expose that publicly, and this tool
 * never probes Google login/recovery endpoints or fakes such labels.
 */

export const MAX_EMAILS = 300;

export type EmailCheckStatus =
  | "ok" // format valid + domain has MX records
  | "invalid_format"
  | "no_mx" // domain has no mail server (or null MX)
  | "disposable" // format + MX fine, but a known throwaway domain
  | "mx_unknown"; // DNS lookup failed/timed out — cannot confirm

export type EmailProvider = "gmail" | "microsoft" | "yahoo" | "other";

/** Real account state — ONLY ever set from the optional paid provider
 *  (SONJJ_API_KEY), never guessed/probed by us. Absent otherwise. */
export type AccountStatus = "live" | "verify" | "disabled" | "unregistered" | "unknown";

export interface EmailCheckResult {
  email: string;
  status: EmailCheckStatus;
  provider: EmailProvider;
  accountStatus?: AccountStatus;
  /** Domain part (lowercase), empty when format is invalid. */
  domain: string;
  isGmail: boolean;
  isDisposable: boolean;
  isRole: boolean;
  /** Up to 3 MX hostnames, when found. */
  mxHosts: string[];
}

export interface ParsedEmail {
  email: string;
  local: string;
  domain: string;
}

/** Well-known disposable / throwaway email domains (small built-in list). */
export const DISPOSABLE_DOMAINS: ReadonlySet<string> = new Set([
  "10minutemail.com",
  "10minutemail.net",
  "burnermail.io",
  "dispostable.com",
  "dropmail.me",
  "emailondeck.com",
  "fakeinbox.com",
  "getnada.com",
  "grr.la",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "inboxkitten.com",
  "mailcatch.com",
  "maildrop.cc",
  "mailinator.com",
  "mailnesia.com",
  "mintemail.com",
  "mohmal.com",
  "mytemp.email",
  "sharklasers.com",
  "spam4.me",
  "temp-mail.org",
  "tempail.com",
  "tempmail.com",
  "tempmailo.com",
  "throwawaymail.com",
  "trashmail.com",
  "yopmail.com",
  "yopmail.net",
]);

/** Local parts that usually belong to a team/function, not a person. */
export const ROLE_LOCAL_PARTS: ReadonlySet<string> = new Set([
  "abuse",
  "admin",
  "administrator",
  "billing",
  "careers",
  "contact",
  "hello",
  "help",
  "hostmaster",
  "info",
  "jobs",
  "mail",
  "marketing",
  "no-reply",
  "noreply",
  "office",
  "postmaster",
  "privacy",
  "sales",
  "security",
  "support",
  "team",
  "webmaster",
]);

const LOCAL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;

/**
 * Validate one address's syntax. Returns the parsed parts, or null when
 * the format is invalid. Deliberately strict-ish (no quoted strings, no
 * IP-literal domains) — matching what real signup forms accept.
 */
export function parseEmail(raw: string): ParsedEmail | null {
  const email = raw.trim();
  if (!email || email.length > 254) return null;
  if (/\s/.test(email)) return null;

  const at = email.lastIndexOf("@");
  if (at <= 0 || at === email.length - 1) return null;
  // Exactly one @ outside any quoting (quoting unsupported).
  if (email.indexOf("@") !== at) return null;

  const local = email.slice(0, at);
  const domain = email.slice(at + 1).toLowerCase();

  if (local.length > 64) return null;
  if (!LOCAL_RE.test(local)) return null;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return null;
  }

  if (domain.length > 253 || !domain.includes(".")) return null;
  const labels = domain.split(".");
  for (const label of labels) {
    if (!label || label.length > 63 || !LABEL_RE.test(label)) return null;
  }
  const tld = labels[labels.length - 1];
  if (!/^[A-Za-z]{2,}$/.test(tld)) return null;

  return { email, local, domain };
}

export function isGmailDomain(domain: string): boolean {
  return domain === "gmail.com" || domain === "googlemail.com";
}

const MICROSOFT_DOMAINS = new Set([
  "outlook.com","hotmail.com","live.com","msn.com","outlook.com.bd",
  "hotmail.co.uk","live.co.uk","outlook.in","hotmail.in",
]);
const YAHOO_DOMAINS = new Set([
  "yahoo.com","yahoo.co.uk","yahoo.com.bd","yahoo.in","ymail.com","rocketmail.com",
]);

export function providerOf(domain: string): EmailProvider {
  if (isGmailDomain(domain)) return "gmail";
  if (MICROSOFT_DOMAINS.has(domain)) return "microsoft";
  if (YAHOO_DOMAINS.has(domain)) return "yahoo";
  return "other";
}

export function isDisposableDomain(domain: string): boolean {
  return DISPOSABLE_DOMAINS.has(domain);
}

export function isRoleAddress(local: string): boolean {
  // Strip a +tag: support+bd@ → support
  const base = local.toLowerCase().split("+")[0];
  return ROLE_LOCAL_PARTS.has(base);
}

/**
 * Split bulk textarea input into candidate addresses: one per line, also
 * tolerating comma/semicolon separated lists. Trims, drops empties,
 * dedupes case-insensitively (first occurrence wins), caps at MAX_EMAILS.
 */
export function parseBulkEmails(input: string): {
  emails: string[];
  duplicates: number;
  truncated: boolean;
} {
  const parts = input
    .split(/[\n\r,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const emails: string[] = [];
  let duplicates = 0;
  for (const part of parts) {
    const key = part.toLowerCase();
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    seen.add(key);
    emails.push(part);
  }
  return {
    emails: emails.slice(0, MAX_EMAILS),
    duplicates,
    truncated: emails.length > MAX_EMAILS,
  };
}

/**
 * Combine syntax + MX outcome into the final result. `mxHosts` is the
 * domain's MX host list, `null` when DNS could not be checked.
 */
export function buildResult(
  raw: string,
  mxHosts: string[] | null,
): EmailCheckResult {
  const parsed = parseEmail(raw);
  if (!parsed) {
    return {
      email: raw.trim(),
      status: "invalid_format",
      provider: "other",
      domain: "",
      isGmail: false,
      isDisposable: false,
      isRole: false,
      mxHosts: [],
    };
  }
  const disposable = isDisposableDomain(parsed.domain);
  const base = {
    email: parsed.email,
    provider: providerOf(parsed.domain),
    domain: parsed.domain,
    isGmail: isGmailDomain(parsed.domain),
    isDisposable: disposable,
    isRole: isRoleAddress(parsed.local),
  };
  if (mxHosts === null) {
    return { ...base, status: "mx_unknown", mxHosts: [] };
  }
  // Null MX (single "." host) means the domain accepts no mail.
  const realHosts = mxHosts.filter((h) => h && h !== ".");
  if (realHosts.length === 0) {
    return { ...base, status: "no_mx", mxHosts: [] };
  }
  return {
    ...base,
    status: disposable ? "disposable" : "ok",
    mxHosts: realHosts.slice(0, 3),
  };
}

export interface EmailCheckSummary {
  total: number;
  ok: number;
  invalidFormat: number;
  noMx: number;
  disposable: number;
  mxUnknown: number;
  gmail: number;
  role: number;
  providers: Record<EmailProvider, number>;
  account: Record<AccountStatus, number>;
}

export function summarize(results: readonly EmailCheckResult[]): EmailCheckSummary {
  const summary: EmailCheckSummary = {
    total: results.length,
    ok: 0,
    invalidFormat: 0,
    noMx: 0,
    disposable: 0,
    mxUnknown: 0,
    gmail: 0,
    role: 0,
    providers: { gmail: 0, microsoft: 0, yahoo: 0, other: 0 },
    account: { live: 0, verify: 0, disabled: 0, unregistered: 0, unknown: 0 },
  };
  for (const r of results) {
    if (r.status === "ok") summary.ok += 1;
    else if (r.status === "invalid_format") summary.invalidFormat += 1;
    else if (r.status === "no_mx") summary.noMx += 1;
    else if (r.status === "disposable") summary.disposable += 1;
    else summary.mxUnknown += 1;
    if (r.isGmail) summary.gmail += 1;
    if (r.isRole) summary.role += 1;
    summary.providers[r.provider] += 1;
    if (r.accountStatus) summary.account[r.accountStatus] += 1;
  }
  return summary;
}

/** Addresses that passed format + MX (disposable counts as deliverable). */
export function validEmails(results: readonly EmailCheckResult[]): string[] {
  return results
    .filter((r) => r.status === "ok" || r.status === "disposable")
    .map((r) => r.email);
}

/** Addresses that failed format or have no mail server. */
export function invalidEmails(results: readonly EmailCheckResult[]): string[] {
  return results
    .filter((r) => r.status === "invalid_format" || r.status === "no_mx")
    .map((r) => r.email);
}

/** Plain-text report for download. */
export function resultsToText(results: readonly EmailCheckResult[]): string {
  const label: Record<EmailCheckStatus, string> = {
    ok: "OK (format + MX)",
    invalid_format: "INVALID FORMAT",
    no_mx: "NO MX (no mail server)",
    disposable: "DISPOSABLE DOMAIN",
    mx_unknown: "MX UNKNOWN (DNS check failed)",
  };
  const lines = results.map((r) => {
    const notes = [
      r.provider !== "other" ? r.provider : "",
      r.isRole ? "role address" : "",
      r.accountStatus ? `account: ${r.accountStatus}` : "",
    ].filter(Boolean);
    return `${r.email}\t${label[r.status]}${notes.length ? `\t${notes.join(", ")}` : ""}`;
  });
  return [
    "CodeByXolve Email Checker — format & domain (MX) check only.",
    "Note: account live/verify/disabled is shown only when the optional paid provider is configured; otherwise only format & MX are checked.",
    "",
    ...lines,
    "",
  ].join("\n");
}

/** Client-side search filter over results (email substring, any case). */
export function filterResults(
  results: readonly EmailCheckResult[],
  query: string,
): EmailCheckResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...results];
  return results.filter((r) => r.email.toLowerCase().includes(needle));
}

/** Split into fixed-size chunks for real-time progressive checking. */
export function chunkEmails<T>(items: readonly T[], size = 25): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

export type StatusFilter = "all" | EmailCheckStatus | AccountStatus;

export function filterByStatus(
  results: readonly EmailCheckResult[],
  filter: StatusFilter,
): EmailCheckResult[] {
  if (filter === "all") return [...results];
  return results.filter(
    (r) => r.status === filter || r.accountStatus === filter,
  );
}

/** Grouped result buckets for the clean grouped-cards UI. */
export type ResultGroupKey =
  | "valid"
  | "invalid"
  | "disposable"
  | "unknown"
  | "live"
  | "verify"
  | "disabled"
  | "unregistered";

export interface ResultGroup {
  key: ResultGroupKey;
  results: EmailCheckResult[];
}

/**
 * Group results for display. Honest labels: without the optional paid
 * provider the best bucket is "valid" (format + MX) — never "live".
 * When account status data is present (paid provider), those addresses
 * group under live/verify/disabled; the rest keep status groups.
 * Empty groups are omitted; order is fixed.
 */
export function groupResults(
  results: readonly EmailCheckResult[],
): ResultGroup[] {
  const buckets = new Map<ResultGroupKey, EmailCheckResult[]>();
  const push = (key: ResultGroupKey, r: EmailCheckResult) => {
    const arr = buckets.get(key) ?? [];
    arr.push(r);
    buckets.set(key, arr);
  };
  for (const r of results) {
    if (r.accountStatus === "live") push("live", r);
    else if (r.accountStatus === "verify") push("verify", r);
    else if (r.accountStatus === "disabled") push("disabled", r);
    else if (r.accountStatus === "unregistered") push("unregistered", r);
    else if (r.accountStatus === "unknown") push("unknown", r);
    else if (r.status === "ok") push("valid", r);
    else if (r.status === "disposable") push("disposable", r);
    else if (r.status === "mx_unknown") push("unknown", r);
    else push("invalid", r); // invalid_format + no_mx
  }
  const order: ResultGroupKey[] = [
    "live",
    "valid",
    "verify",
    "disposable",
    "unregistered",
    "unknown",
    "disabled",
    "invalid",
  ];
  return order
    .filter((key) => (buckets.get(key)?.length ?? 0) > 0)
    .map((key) => ({ key, results: buckets.get(key)! }));
}

/** CSV (opens in Excel) for one group: email,status,provider,notes. */
export function groupToCsv(group: ResultGroup): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = group.results.map((r) =>
    [
      esc(r.email),
      esc(r.accountStatus ?? r.status),
      esc(r.provider),
      esc(r.isRole ? "role address" : ""),
    ].join(","),
  );
  return ["email,status,provider,notes", ...rows, ""].join("\r\n");
}
