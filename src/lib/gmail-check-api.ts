/**
 * Optional FREE third-party Gmail status API (NETNIT, netnit.net —
 * successor of the mbahbabat Bulk Gmail Checker). SERVER-ONLY: import
 * only from API routes.
 *
 * Active only when GMAIL_CHECK_API_KEY is set in server env. The key is
 * created in the owner's NETNIT account (Developer > Create API Keys);
 * free tier = 1,000 credits/day, 1 credit per email checked.
 *
 * Docs (netnit.net/docs/developer-api-keys, verified 13 Dec 2026):
 *   POST https://apikey.netnit.net/deepcheck   (max 500 emails/request)
 *   Headers: Content-Type: application/json
 *            Authorization: Bearer <API_KEY>
 *   Body:    { "mail": ["a@gmail.com", ...] }
 *   Reply:   { "results": [{ "email", "status", "details" }],
 *              "subscription_credits_remaining", "api_credits_remaining" }
 *   Deep statuses: live | ver (phone verification) | unregistered |
 *                  disabled | failed (refunded, retryable)
 *
 * NOTE: the old mbahbabat endpoint
 * (gmail-validation.mbahbabat.workers.dev/check1, bare-array reply,
 * "verify" status) is dead for netnit keys — that mismatch made live
 * status silently fall back to Valid. Parser still accepts the legacy
 * bare-array shape for safety.
 *
 * Env overrides: GMAIL_CHECK_API_BASE (default https://apikey.netnit.net)
 * or GMAIL_CHECK_API_URL (full endpoint URL, wins over base).
 *
 * Without the key (or if the API is down/slow/errors) this is a no-op
 * and the checker stays honest format+MX "Valid" groups. We never
 * probe Google ourselves; live/verify/disabled/unregistered, when
 * shown, is this provider's answer and may be wrong — UI copy says so.
 */
import type { AccountStatus, EmailCheckResult } from "./email-check";

const DEFAULT_BASE = "https://apikey.netnit.net";
const TIMEOUT_MS = 20_000;
/** Our chunk size; provider deepcheck ceiling is 500/request. */
export const GMAIL_API_BATCH = 100;

export function gmailCheckApiEnabled(): boolean {
  return Boolean(process.env.GMAIL_CHECK_API_KEY?.trim());
}

export function gmailCheckApiUrl(): string {
  const url = process.env.GMAIL_CHECK_API_URL?.trim();
  if (url) return url;
  const base = (process.env.GMAIL_CHECK_API_BASE?.trim() || DEFAULT_BASE)
    .replace(/\/+$/, "");
  return `${base}/deepcheck`;
}

/** Map one provider status string to our account status. */
export function mapGmailApiStatus(raw: unknown): AccountStatus {
  switch (typeof raw === "string" ? raw.trim().toLowerCase() : "") {
    case "live":
    case "good": // fastcheck status, if endpoint ever switched
      return "live";
    case "ver": // netnit deepcheck: phone verification screen required
    case "verify": // legacy mbahbabat spelling
      return "verify";
    case "disabled":
      return "disabled";
    case "unregistered":
      return "unregistered";
    default:
      // "failed" (refunded/retryable), "bad" (ambiguous) -> honest unknown.
      return "unknown";
  }
}

/**
 * Parse provider reply into email(lowercase) -> raw status string.
 * Accepts netnit { results: [...] } and legacy bare array.
 */
export function parseGmailApiRawResponse(
  payload: unknown,
): Map<string, string> {
  const map = new Map<string, string>();
  const items = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" &&
        Array.isArray((payload as Record<string, unknown>).results)
      ? ((payload as Record<string, unknown>).results as unknown[])
      : [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.email !== "string" || !obj.email) continue;
    map.set(
      obj.email.trim().toLowerCase(),
      typeof obj.status === "string" ? obj.status.trim().toLowerCase() : "",
    );
  }
  return map;
}

/** Parse provider reply into email(lowercase) -> account status. */
export function parseGmailApiResponse(
  payload: unknown,
): Map<string, AccountStatus> {
  const map = new Map<string, AccountStatus>();
  for (const [email, raw] of parseGmailApiRawResponse(payload)) {
    map.set(email, mapGmailApiStatus(raw));
  }
  return map;
}

async function checkBatchRaw(
  emails: string[],
  apiKey: string,
): Promise<Map<string, string>> {
  try {
    const res = await fetch(gmailCheckApiUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ mail: emails }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return new Map();
    return parseGmailApiRawResponse(await res.json().catch(() => null));
  } catch {
    return new Map();
  }
}

/**
 * Enrich Gmail results with provider account status, in place.
 * No-op without GMAIL_CHECK_API_KEY. Only format-valid Gmail addresses
 * are sent. "failed" emails are retried once (docs: refunded, retry
 * with backoff). Any failure leaves results untouched (Valid fallback).
 * Returns true when the provider is configured.
 */
export async function enrichWithGmailCheckApi(
  results: EmailCheckResult[],
): Promise<boolean> {
  const apiKey = process.env.GMAIL_CHECK_API_KEY?.trim();
  if (!apiKey) return false;
  const targets = results.filter(
    (r) => r.isGmail && r.status !== "invalid_format",
  );
  const unique = [...new Map(targets.map((r) => [r.email.toLowerCase(), r.email])).values()];
  const raw = new Map<string, string>();
  for (let i = 0; i < unique.length; i += GMAIL_API_BATCH) {
    const batch = await checkBatchRaw(unique.slice(i, i + GMAIL_API_BATCH), apiKey);
    for (const [email, status] of batch) raw.set(email, status);
  }
  // One retry for provider "failed" (temporary load; credit refunded).
  const failed = unique.filter(
    (email) => raw.get(email.toLowerCase()) === "failed",
  );
  if (failed.length > 0) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    for (let i = 0; i < failed.length; i += GMAIL_API_BATCH) {
      const batch = await checkBatchRaw(failed.slice(i, i + GMAIL_API_BATCH), apiKey);
      for (const [email, status] of batch) {
        if (status && status !== "failed") raw.set(email, status);
      }
    }
  }
  for (const r of targets) {
    const status = raw.get(r.email.toLowerCase());
    // Only set when provider actually answered; missing/failed stays
    // unset so the honest Valid group shows instead of fake Unknown.
    if (status && status !== "failed") {
      r.accountStatus = mapGmailApiStatus(status);
    }
  }
  return true;
}
