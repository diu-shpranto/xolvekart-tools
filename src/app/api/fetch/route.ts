import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { HUMAN_COOKIE, turnstileEnabled, verifyHumanToken } from "@/lib/human";
import { fetchMailboxCode } from "@/lib/microsoft";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * PUBLIC endpoint — no login (see /docs). One account per request.
 * The schema is STRICT: any extra field — including a `password`
 * field — is rejected outright. Passwords must never reach this
 * server (the browser drops them during parsing).
 * Tokens/codes are never logged or stored.
 */

const MAX_BODY_BYTES = 16_384;
const PER_MINUTE_LIMIT = 60; // per IP — enough for a 50-line bulk run
const PER_DAY_LIMIT = 1000; // per IP daily cap

const Body = z
  .object({
    email: z
      .string()
      .email()
      .max(254)
      .refine((value) => {
        const domain = value.split("@")[1] ?? "";
        return domain.includes(".") && !domain.startsWith(".") && !domain.endsWith(".");
      }, "email domain looks invalid"),
    refreshToken: z.string().min(20).max(4096),
    clientId: z.string().uuid(),
    senderKeyword: z.string().max(80).optional(),
    sinceMs: z.number().int().positive().optional(),
  })
  .strict();

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { ...CORS_HEADERS, "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  const minute = rateLimit(`fetch:${ip}`, PER_MINUTE_LIMIT, 60_000);
  if (!minute.ok) {
    return json(
      { status: "rate_limited", errorCode: "local_rate_limit", retryAfterSeconds: minute.retryAfterSeconds },
      429,
    );
  }
  const day = rateLimit(`fetch-day:${ip}`, PER_DAY_LIMIT, 24 * 60 * 60_000);
  if (!day.ok) {
    return json(
      { status: "rate_limited", errorCode: "daily_limit", retryAfterSeconds: day.retryAfterSeconds },
      429,
    );
  }

  // Optional Turnstile: only enforced when both env keys are set.
  if (turnstileEnabled()) {
    const cookieStore = await cookies();
    if (!verifyHumanToken(cookieStore.get(HUMAN_COOKIE)?.value)) {
      return json({ error: "human_check_required" }, 403);
    }
  }

  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ error: "body_too_large" }, 413);
  }
  const text = await req.text().catch(() => "");
  if (text.length > MAX_BODY_BYTES) {
    return json({ error: "body_too_large" }, 413);
  }
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ error: "invalid_request" }, 400);
  }
  if (raw && typeof raw === "object" && "password" in raw) {
    return json({ error: "password_not_accepted" }, 400);
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return json({ error: "invalid_request" }, 400);
  }

  const { email, refreshToken, clientId, senderKeyword, sinceMs } = parsed.data;
  const result = await fetchMailboxCode({
    email,
    refreshToken,
    clientId,
    filters: { senderKeyword, sinceMs },
  });
  return json(result);
}
