import { NextResponse } from "next/server";
import { z } from "zod";
import { lookupMxRecords, type MxRecord } from "@/lib/mx-lookup";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeDomainInput } from "@/lib/text-tools";

export const runtime = "nodejs";
export const maxDuration = 20;

/**
 * PUBLIC MX lookup — returns a domain's mail server records exactly
 * as published in DNS. Nothing is stored or logged. A failed/timed-out
 * DNS check is reported as "unknown", never disguised as "no MX".
 */

const MAX_DOMAINS = 50;
const MAX_BODY_BYTES = 32_768;
const PER_MINUTE_LIMIT = 30; // per IP
const PER_DAY_LIMIT = 2_000;
const MX_CONCURRENCY = 10;

const Body = z
  .object({
    domains: z.array(z.string().max(320)).min(1).max(MAX_DOMAINS),
  })
  .strict();

export type MxCheckStatus = "ok" | "no_mx" | "invalid" | "unknown";

export interface MxCheckResult {
  input: string;
  domain: string;
  status: MxCheckStatus;
  records: MxRecord[];
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const minute = rateLimit(`mx-check:${ip}`, PER_MINUTE_LIMIT, 60_000);
  if (!minute.ok) {
    return json({ error: "rate_limited", retryAfterSeconds: minute.retryAfterSeconds }, 429);
  }
  const day = rateLimit(`mx-check-day:${ip}`, PER_DAY_LIMIT, 24 * 60 * 60_000);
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

  // Normalize + dedupe server-side too; never trust the client.
  const entries: Array<{ input: string; domain: string | null }> = [];
  const seen = new Set<string>();
  for (const input of parsed.data.domains) {
    const domain = normalizeDomainInput(input);
    const key = domain ?? input.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({ input: input.trim(), domain });
  }

  const recordsByDomain = new Map<string, MxRecord[] | null>();
  const queue = entries
    .map((e) => e.domain)
    .filter((d): d is string => d !== null);
  async function worker() {
    for (;;) {
      const domain = queue.shift();
      if (!domain) return;
      recordsByDomain.set(domain, await lookupMxRecords(domain));
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(MX_CONCURRENCY, queue.length) }, worker),
  );

  const results: MxCheckResult[] = entries.map((entry) => {
    if (!entry.domain) {
      return { input: entry.input, domain: "", status: "invalid", records: [] };
    }
    const records = recordsByDomain.get(entry.domain) ?? null;
    if (records === null) {
      return { input: entry.input, domain: entry.domain, status: "unknown", records: [] };
    }
    return {
      input: entry.input,
      domain: entry.domain,
      status: records.length > 0 ? "ok" : "no_mx",
      records,
    };
  });

  return json({ results });
}
