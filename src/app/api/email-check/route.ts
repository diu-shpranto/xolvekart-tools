import { NextResponse } from "next/server";
import { z } from "zod";
import {
  MAX_EMAILS,
  buildResult,
  parseEmail,
  summarize,
  type EmailCheckResult,
} from "@/lib/email-check";
import { lookupMxHosts } from "@/lib/mx-lookup";
import { rateLimit } from "@/lib/rate-limit";
import { enrichWithSonjj, sonjjEnabled } from "@/lib/sonjj";
import {
  enrichWithGmailCheckApi,
  gmailCheckApiEnabled,
} from "@/lib/gmail-check-api";

export const runtime = "nodejs";
export const maxDuration = 20;

/**
 * PUBLIC email checker — syntax + domain MX records only.
 * It never probes Google (or any provider) login/recovery endpoints, so it
 * cannot and does not claim an account exists / is disabled / needs
 * verification. Submitted emails are processed only to build this response:
 * nothing is stored or logged.
 */

const MAX_BODY_BYTES = 131_072;
const PER_MINUTE_LIMIT = 60; // per IP — client checks in 25-email chunks (300 = 12 calls)
const PER_DAY_LIMIT = 5_000;
const MX_CONCURRENCY = 20;

const Body = z
  .object({
    emails: z.array(z.string().max(254)).min(1).max(MAX_EMAILS),
  })
  .strict();

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const minute = rateLimit(`email-check:${ip}`, PER_MINUTE_LIMIT, 60_000);
  if (!minute.ok) {
    return json({ error: "rate_limited", retryAfterSeconds: minute.retryAfterSeconds }, 429);
  }
  const day = rateLimit(`email-check-day:${ip}`, PER_DAY_LIMIT, 24 * 60 * 60_000);
  if (!day.ok) {
    return json({ error: "rate_limited", retryAfterSeconds: day.retryAfterSeconds }, 429);
  }

  const text = await req.text().catch(() => "");
  if (text.length > MAX_BODY_BYTES) return json({ error: "body_too_large" }, 413);
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ error: "invalid_request" }, 400);
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: "invalid_request" }, 400);
  const emails = parsed.data.emails;

  // One DNS lookup per distinct domain, cached for this request only.
  const domains = new Set<string>();
  for (const email of emails) {
    const p = parseEmail(email);
    if (p) domains.add(p.domain);
  }
  const mxByDomain = new Map<string, string[] | null>();
  const queue = [...domains];
  async function worker() {
    for (;;) {
      const domain = queue.shift();
      if (!domain) return;
      mxByDomain.set(domain, await lookupMxHosts(domain));
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(MX_CONCURRENCY, queue.length) }, worker),
  );

  const results: EmailCheckResult[] = emails.map((email) => {
    const p = parseEmail(email);
    return buildResult(email, p ? (mxByDomain.get(p.domain) ?? null) : null);
  });

  // Optional account-status providers, server-side only, absent key =
  // silently format+MX only:
  // - GMAIL_CHECK_API_KEY: free third-party Gmail live/verify/disabled/
  //   unregistered (Gmail addresses only; failure = Valid fallback).
  // - SONJJ_API_KEY: paid provider for Gmail/Outlook.
  const accountStatusEnabled = gmailCheckApiEnabled() || sonjjEnabled();
  if (gmailCheckApiEnabled()) await enrichWithGmailCheckApi(results);
  if (sonjjEnabled()) await enrichWithSonjj(results);

  return json({ results, summary: summarize(results), accountStatusEnabled });
}
