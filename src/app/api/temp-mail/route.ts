import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import {
  DEFAULT_TEMP_DOMAIN,
  TEMP_MAIL_API,
  TEMP_MAIL_DOMAINS,
  normalizeList,
  normalizeMessage,
  normalizeUsername,
  parseNewMailbox,
  withDomain,
} from "@/lib/temp-mail";

export const runtime = "nodejs";
export const maxDuration = 20;

/**
 * PUBLIC temp-mail proxy — no login, no API key (Guerrilla Mail).
 * Nothing is stored or logged here: the provider session token is held by
 * the visitor's browser and forwarded per request; mail content is only
 * passed through (sanitized to plain text) in the response.
 */

const MAX_BODY_BYTES = 4_096;
const PER_MINUTE_LIMIT = 60; // per IP — covers 15s auto-refresh + reads
const PER_DAY_LIMIT = 1_500;
const NEW_PER_MINUTE_LIMIT = 10; // address creation is stricter
const UPSTREAM_TIMEOUT_MS = 10_000;

const Session = z.string().regex(/^[A-Za-z0-9_-]{10,128}$/);
const Body = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("new"),
      domain: z.enum(TEMP_MAIL_DOMAINS).optional(),
      username: z.string().max(30).optional(),
    })
    .strict(),
  z.object({ action: z.literal("list"), session: Session }).strict(),
  z
    .object({
      action: z.literal("read"),
      session: Session,
      id: z.string().regex(/^\d{1,20}$/),
    })
    .strict(),
  z
    .object({
      action: z.literal("delete"),
      session: Session,
      address: z.string().email().max(254),
    })
    .strict(),
]);

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function provider(params: Record<string, string>): Promise<unknown> {
  const url = `${TEMP_MAIL_API}?${new URLSearchParams(params).toString()}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; CodeByXolve/1.0)" },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`provider_http_${res.status}`);
  const text = await res.text();
  if (text.length > 1_000_000) throw new Error("provider_response_too_large");
  return JSON.parse(text) as unknown;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const minute = rateLimit(`temp-mail:${ip}`, PER_MINUTE_LIMIT, 60_000);
  if (!minute.ok) {
    return json({ error: "rate_limited", retryAfterSeconds: minute.retryAfterSeconds }, 429);
  }
  const day = rateLimit(`temp-mail-day:${ip}`, PER_DAY_LIMIT, 24 * 60 * 60_000);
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
  const input = parsed.data;

  try {
    switch (input.action) {
      case "new": {
        const fresh = rateLimit(`temp-mail-new:${ip}`, NEW_PER_MINUTE_LIMIT, 60_000);
        if (!fresh.ok) {
          return json(
            { error: "rate_limited", retryAfterSeconds: fresh.retryAfterSeconds },
            429,
          );
        }
        const domain = input.domain ?? DEFAULT_TEMP_DOMAIN;
        const username = input.username ? normalizeUsername(input.username) : null;
        if (input.username && !username) return json({ error: "invalid_username" }, 400);
        let mailbox = parseNewMailbox(
          await provider({ f: "get_email_address", lang: "en", site: domain }),
        );
        if (!mailbox) return json({ error: "provider_unavailable" }, 502);
        if (username) {
          const renamed = parseNewMailbox(
            await provider({
              f: "set_email_user",
              email_user: username,
              lang: "en",
              sid_token: mailbox.session,
              site: domain,
            }),
          );
          if (!renamed || renamed.address.split("@")[0] !== username) {
            return json({ error: "username_unavailable" }, 409);
          }
          mailbox = renamed;
        }
        // Provider delivers mail for the same username at every listed
        // domain into this inbox; present the chosen domain.
        return json({
          address: withDomain(mailbox.address, domain),
          session: mailbox.session,
          domain,
          provider: "Guerrilla Mail",
          lifetimeMinutes: 60,
        });
      }
      case "list": {
        const data = await provider({
          f: "check_email",
          seq: "0",
          sid_token: input.session,
        });
        return json({ messages: normalizeList(data) });
      }
      case "read": {
        const data = await provider({
          f: "fetch_email",
          email_id: input.id,
          sid_token: input.session,
        });
        const message = normalizeMessage(data);
        if (!message) return json({ error: "message_not_found" }, 404);
        return json({ message });
      }
      case "delete": {
        // Best effort: ask the provider to forget the address now.
        await provider({
          f: "forget_me",
          email_addr: input.address,
          sid_token: input.session,
        }).catch(() => null);
        return json({ ok: true });
      }
    }
  } catch {
    // Honest failure — no fake inbox. Details (incl. session) never logged.
    return json({ error: "provider_unavailable" }, 502);
  }
}
