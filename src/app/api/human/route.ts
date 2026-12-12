import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createHumanToken,
  HUMAN_COOKIE,
  turnstileEnabled,
  verifyTurnstileResponse,
} from "@/lib/human";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const Body = z.object({ token: z.string().min(1).max(4096) }).strict();

/**
 * One-time Turnstile verification → signed human-pass cookie (30 min).
 * If Turnstile env vars are not set this simply reports disabled and
 * the public tool works without any human check.
 */
export async function POST(req: Request) {
  if (!turnstileEnabled()) {
    return NextResponse.json({ ok: true, enabled: false });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = rateLimit(`human:${ip}`, 30, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "rate_limited", retryAfterSeconds: limit.retryAfterSeconds },
      { status: 429 },
    );
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }
  const ok = await verifyTurnstileResponse(parsed.data.token, ip);
  if (!ok) {
    return NextResponse.json({ ok: false, error: "human_check_failed" }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true, enabled: true });
  res.cookies.set(HUMAN_COOKIE, createHumanToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 60,
  });
  return res;
}
