import { Resolver } from "node:dns/promises";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  MAX_EMAILS,
  buildResult,
  parseEmail,
  summarize,
  type EmailCheckResult,
} from "@/lib/email-check";
import { rateLimit } from "@/lib/rate-limit";
import { enrichWithSonjj, sonjjEnabled } from "@/lib/sonjj";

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
const DNS_TIMEOUT_MS = 3_000;
const MX_CONCURRENCY = 20;

const Body = z
  .object({
    emails: z.array(z.string().max(254)).min(1).max(MAX_EMAILS),
  })
  .strict();

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const resolver = new Resolver({ timeout: DNS_TIMEOUT_MS, tries: 1 });

/**
 * MX hosts for a domain, sorted by priority. [] = domain has no mail
 * server (incl. null MX). null = DNS check itself failed/timed out.
 * Primary: system resolver. Fallback: DNS-over-HTTPS (domain name only),
 * for hosts where UDP DNS is blocked/refused.
 */
async function lookupMx(domain: string): Promise<string[] | null> {
  try {
    const records = await resolver.resolveMx(domain);
    return records
      .sort((a, b) => a.priority - b.priority)
      .map((r) => r.exchange.replace(/\.$/, "").toLowerCase());
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    // ENOTFOUND: domain does not exist. ENODATA: exists, no MX records.
    if (code === "ENOTFOUND" || code === "ENODATA") return [];
    return lookupMxDoh(domain);
  }
}

async function lookupMxDoh(domain: string): Promise<string[] | null> {
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(DNS_TIMEOUT_MS),
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      Status?: number;
      Answer?: Array<{ type: number; data: string }>;
    };
    if (data.Status === 3) return []; // NXDOMAIN
    if (data.Status !== 0) return null;
    const records = (data.Answer ?? [])
      .filter((a) => a.type === 15)
      .map((a) => {
        const [priority, host] = a.data.trim().split(/\s+/);
        return { priority: Number(priority) || 0, host: (host ?? "").replace(/\.$/, "").toLowerCase() };
      })
      .filter((r) => r.host);
    return records.sort((a, b) => a.priority - b.priority).map((r) => r.host);
  } catch {
    return null;
  }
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
      mxByDomain.set(domain, await lookupMx(domain));
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(MX_CONCURRENCY, queue.length) }, worker),
  );

  const results: EmailCheckResult[] = emails.map((email) => {
    const p = parseEmail(email);
    return buildResult(email, p ? (mxByDomain.get(p.domain) ?? null) : null);
  });

  // Optional paid provider (SONJJ_API_KEY): real live/verify/disabled for
  // Gmail/Outlook only. Absent key = silently format+MX only.
  const accountStatusEnabled = sonjjEnabled();
  if (accountStatusEnabled) await enrichWithSonjj(results);

  return json({ results, summary: summarize(results), accountStatusEnabled });
}
