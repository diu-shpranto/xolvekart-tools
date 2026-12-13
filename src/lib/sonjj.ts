/**
 * Optional paid-provider hook (Sonjj) for real Gmail/Outlook account state
 * (live / verify / disabled). SERVER-ONLY: import only from API routes.
 *
 * Active only when SONJJ_API_KEY is set in server env. The key is never
 * sent to the browser. Without the key this module does nothing and the
 * checker stays format+MX only with its honest copy. We never probe
 * Google/Microsoft ourselves; account state, when shown, is the paid
 * provider's answer.
 */
import type { AccountStatus, EmailCheckResult } from "./email-check";

const DEFAULT_URL = "https://app.sonjj.com/api/check_email";
const TIMEOUT_MS = 6_000;
const CONCURRENCY = 5;
/** Hard cap per API request so a bulk run cannot burn unbounded credits. */
export const SONJJ_PER_REQUEST_CAP = 25;

export function sonjjEnabled(): boolean {
  return Boolean(process.env.SONJJ_API_KEY?.trim());
}

/** Map a provider response (unknown shape) to our account status. */
export function mapSonjjStatus(payload: unknown): AccountStatus {
  const raw = extractStatusString(payload).toLowerCase();
  if (!raw) return "unknown";
  if (/(^|[^a-z])(live|valid|active|ok|good|exist)/.test(raw)) return "live";
  if (/verif|checkpoint|challenge|security/.test(raw)) return "verify";
  if (/die|dead|disabled|disable|invalid|not.?exist|deleted|banned/.test(raw))
    return "disabled";
  return "unknown";
}

function extractStatusString(payload: unknown): string {
  if (typeof payload === "string") return payload;
  if (!payload || typeof payload !== "object") return "";
  const obj = payload as Record<string, unknown>;
  for (const key of ["status", "result", "state", "account_status", "check_status", "message"]) {
    const v = obj[key];
    if (typeof v === "string" && v.trim()) return v;
    if (typeof v === "boolean") return v ? "live" : "disabled";
  }
  for (const key of ["data", "result_data", "info"]) {
    const nested = extractStatusString(obj[key]);
    if (nested) return nested;
  }
  if (typeof obj.live === "boolean") return obj.live ? "live" : "disabled";
  if (typeof obj.valid === "boolean") return obj.valid ? "live" : "disabled";
  return "";
}

async function checkOne(email: string, apiKey: string): Promise<AccountStatus> {
  try {
    const res = await fetch(process.env.SONJJ_API_URL?.trim() || DEFAULT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": apiKey,
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return "unknown";
    return mapSonjjStatus(await res.json().catch(() => null));
  } catch {
    return "unknown";
  }
}

/**
 * Enrich Gmail/Microsoft results with provider account status, in place.
 * No-op without SONJJ_API_KEY. Cached per email within this request.
 */
export async function enrichWithSonjj(
  results: EmailCheckResult[],
): Promise<boolean> {
  const apiKey = process.env.SONJJ_API_KEY?.trim();
  if (!apiKey) return false;
  const key: string = apiKey;
  const targets = results
    .filter(
      (r) =>
        (r.provider === "gmail" || r.provider === "microsoft") &&
        r.status !== "invalid_format" &&
        !r.accountStatus,
    )
    .slice(0, SONJJ_PER_REQUEST_CAP);
  const cache = new Map<string, Promise<AccountStatus>>();
  const queue = [...targets];
  async function worker() {
    for (;;) {
      const r = queue.shift();
      if (!r) return;
      const cacheKey = r.email.toLowerCase();
      if (!cache.has(cacheKey)) cache.set(cacheKey, checkOne(r.email, key));
      r.accountStatus = await cache.get(cacheKey);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker),
  );
  return true;
}
