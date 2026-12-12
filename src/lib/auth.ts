import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Single-admin session auth for the optional /admin page only.
 * The public tool (homepage + /api/fetch) needs no login.
 */

export const SESSION_COOKIE = "xolvemail_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function isConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.SESSION_SECRET);
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** Timing-safe password check (compares hashes so length does not leak). */
export function checkAdminPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !candidate) return false;
  return timingSafeEqual(sha256(candidate), sha256(expected));
}

function sign(payload: string): string {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(payload)
    .digest("base64url");
}

export function createSessionToken(now = Date.now()): string {
  const payload = String(now + SESSION_TTL_MS);
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token || !process.env.SESSION_SECRET) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const expiry = Number(payload);
  return Number.isFinite(expiry) && expiry > now;
}
