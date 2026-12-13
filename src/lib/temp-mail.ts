import { htmlToText } from "./extractor";

/**
 * Temp Mail provider: Guerrilla Mail (api.guerrillamail.com) — free, no API
 * key, no account. Verified live from the build VM on 13 Dec 2026:
 * get_email_address / check_email / fetch_email / del_email / forget_me all
 * returned 200 JSON. (1secmail returned empty replies; mail.tm requires
 * programmatic account creation, so it was not used.)
 *
 * Mail passes through Guerrilla Mail's servers and is deleted by them after
 * ~1 hour. We store nothing: the session token lives only in the visitor's
 * browser tab and is forwarded per-request.
 */

export const TEMP_MAIL_PROVIDER = "Guerrilla Mail";
export const TEMP_MAIL_API = "https://api.guerrillamail.com/ajax.php";

/**
 * Free domains offered in the selector — the best few from the provider's
 * own domain list (verified 13 Dec 2026 against their site dropdown).
 * Provider behaviour (their UI states it plainly): mail to the same
 * username at ANY of these domains arrives in the same inbox; the domain
 * is the displayed host. Default is the least disposable-looking one.
 */
export const TEMP_MAIL_DOMAINS = [
  "pokemail.net",
  "sharklasers.com",
  "grr.la",
  "guerrillamail.com",
  "spam4.me",
  "guerrillamail.info",
] as const;
export type TempMailDomain = (typeof TEMP_MAIL_DOMAINS)[number];
export const DEFAULT_TEMP_DOMAIN: TempMailDomain = "pokemail.net";

export function isTempMailDomain(value: unknown): value is TempMailDomain {
  return typeof value === "string" && (TEMP_MAIL_DOMAINS as readonly string[]).includes(value);
}

/** Custom username: 3–30 chars, letters/digits/dot/underscore/hyphen. */
export function normalizeUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const user = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(user) ? user : null;
}

/** Swap the domain part of an address (same inbox, provider behaviour). */
export function withDomain(address: string, domain: TempMailDomain): string {
  const user = address.split("@")[0] ?? "";
  return user ? `${user}@${domain}` : address;
}

export interface TempMailSummary {
  id: string;
  from: string;
  subject: string;
  excerpt: string;
  date: string;
  read: boolean;
}

export interface TempMailMessage extends TempMailSummary {
  body: string;
}

const MAX_SUBJECT = 300;
const MAX_EXCERPT = 400;
const MAX_BODY = 20_000;

/** Provider fields may contain HTML entities/markup — always return plain text. */
export function sanitizeText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return htmlToText(value).replace(/\s+\n/g, "\n").slice(0, max).trim();
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

export function normalizeSummary(raw: unknown): TempMailSummary | null {
  const m = asRecord(raw);
  const id = m.mail_id;
  if (typeof id !== "number" && typeof id !== "string") return null;
  return {
    id: String(id),
    from: sanitizeText(m.mail_from, 200) || "—",
    subject: sanitizeText(m.mail_subject, MAX_SUBJECT) || "(no subject)",
    excerpt: sanitizeText(m.mail_excerpt, MAX_EXCERPT),
    date: sanitizeText(m.mail_date, 60),
    read: m.mail_read === 1 || m.mail_read === "1" || m.mail_read === true,
  };
}

/** check_email embeds full bodies — strip them; list returns summaries only. */
export function normalizeList(raw: unknown): TempMailSummary[] {
  const list = asRecord(raw).list;
  if (!Array.isArray(list)) return [];
  return list
    .map(normalizeSummary)
    .filter((m): m is TempMailSummary => m !== null)
    .slice(0, 50);
}

export function normalizeMessage(raw: unknown): TempMailMessage | null {
  const summary = normalizeSummary(raw);
  if (!summary) return null;
  const body = sanitizeText(asRecord(raw).mail_body, MAX_BODY);
  return { ...summary, body: body || summary.excerpt };
}

export function parseNewMailbox(raw: unknown): { address: string; session: string } | null {
  const m = asRecord(raw);
  const address = typeof m.email_addr === "string" ? m.email_addr.trim() : "";
  const session = typeof m.sid_token === "string" ? m.sid_token.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || !session) return null;
  return { address, session };
}
