/**
 * Optional FREE third-party Gmail status API (Bulk Gmail Checker,
 * gmail-validation.mbahbabat.workers.dev). SERVER-ONLY: import only
 * from API routes.
 *
 * Active only when GMAIL_CHECK_API_KEY is set in server env. The key is
 * obtained through the provider's intended flow: visit their main app
 * (https://mbahbabat.github.io/bulk-gmail-checker/execute/), open
 * "MY ACCOUNT", copy the auto-generated API key, set it as
 * GMAIL_CHECK_API_KEY in Vercel env. Docs claim 500,000 requests/day.
 * Key generation is origin-restricted to their domain — we never
 * circumvent that; the owner copies their own key.
 *
 * Without the key (or if the API is down/slow/errors) this is a no-op
 * and the checker stays honest format+MX "Valid" groups. We never
 * probe Google ourselves; live/verify/disabled/unregistered, when
 * shown, is this provider's answer and may be wrong — UI copy says so.
 */
import type { AccountStatus, EmailCheckResult } from "./email-check";

const DEFAULT_URL = "https://gmail-validation.mbahbabat.workers.dev/check1";
const TIMEOUT_MS = 15_000;
/** Provider's normal-server batch limit per request. */
export const GMAIL_API_BATCH = 100;

export function gmailCheckApiEnabled(): boolean {
  return Boolean(process.env.GMAIL_CHECK_API_KEY?.trim());
}

/** Map one provider status string to our account status. */
export function mapGmailApiStatus(raw: unknown): AccountStatus {
  switch (typeof raw === "string" ? raw.trim().toLowerCase() : "") {
    case "live":
      return "live";
    case "verify":
      return "verify";
    case "disabled":
      return "disabled";
    case "unregistered":
      return "unregistered";
    default:
      // "bad" = verify OR disabled OR unregistered — ambiguous, honest unknown.
      return "unknown";
  }
}

/** Parse provider response array into email(lowercase) -> status. */
export function parseGmailApiResponse(
  payload: unknown,
): Map<string, AccountStatus> {
  const map = new Map<string, AccountStatus>();
  if (!Array.isArray(payload)) return map;
  for (const item of payload) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.email !== "string" || !obj.email) continue;
    map.set(obj.email.toLowerCase(), mapGmailApiStatus(obj.status));
  }
  return map;
}

async function checkBatch(
  emails: string[],
  apiKey: string,
): Promise<Map<string, AccountStatus>> {
  try {
    const res = await fetch(
      process.env.GMAIL_CHECK_API_URL?.trim() || DEFAULT_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ mail: emails }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      },
    );
    if (!res.ok) return new Map();
    return parseGmailApiResponse(await res.json().catch(() => null));
  } catch {
    return new Map();
  }
}

/**
 * Enrich Gmail results with provider account status, in place.
 * No-op without GMAIL_CHECK_API_KEY. Only format-valid Gmail addresses
 * are sent. Any failure leaves results untouched (Valid fallback).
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
  const statuses = new Map<string, AccountStatus>();
  for (let i = 0; i < unique.length; i += GMAIL_API_BATCH) {
    const batch = await checkBatch(unique.slice(i, i + GMAIL_API_BATCH), apiKey);
    for (const [email, status] of batch) statuses.set(email, status);
  }
  for (const r of targets) {
    const status = statuses.get(r.email.toLowerCase());
    if (status) r.accountStatus = status;
  }
  return true;
}
