import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Optional Cloudflare Turnstile human check.
 * Enabled only when BOTH env vars are set; otherwise the public tool
 * works without it. After one successful Turnstile verification the
 * browser gets a short-lived signed "human pass" cookie so bulk fetch
 * (many /api/fetch calls) does not need a fresh captcha per account.
 */

export const HUMAN_COOKIE = "xolvemail_human";
const HUMAN_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function turnstileEnabled(): boolean {
  return Boolean(
    process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  );
}

function sign(payload: string): string {
  return createHmac("sha256", process.env.TURNSTILE_SECRET_KEY ?? "")
    .update(payload)
    .digest("base64url");
}

export function createHumanToken(now = Date.now()): string {
  const payload = String(now + HUMAN_TTL_MS);
  return `${payload}.${sign(payload)}`;
}

export function verifyHumanToken(token: string | undefined, now = Date.now()): boolean {
  if (!token || !process.env.TURNSTILE_SECRET_KEY) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const expiry = Number(payload);
  return Number.isFinite(expiry) && expiry > now;
}

/** Verify a Turnstile response token with Cloudflare. Never logs the token. */
export async function verifyTurnstileResponse(token: string, ip?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip && ip !== "local") body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { success?: boolean } | null;
    return data?.success === true;
  } catch {
    return false;
  }
}
