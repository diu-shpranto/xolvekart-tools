import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { extractCodes, extractFromMessages, htmlToText, type ExtractFilters } from "./extractor";
import type { FetchResult, MailboxMessage, MailMessage } from "./types";

/**
 * Mailbox fetch for ONE account (Graph route or IMAP route).
 *
 * Why two routes: account lines in the wild were granted different scopes.
 * Some refresh tokens carry Graph Mail.Read, others only
 * outlook.office.com IMAP.AccessAsUser.All. Asking Microsoft for a scope the
 * token was never granted fails with invalid_grant — which looks exactly
 * like "token expired" but is not. So we try, in order, with ONLY the
 * client_id supplied with the token (no FOCI, no other client IDs):
 *   a) consumers tenant + Graph Mail.Read scope
 *   b) common tenant    + Graph Mail.Read scope
 *   c) no-scope exchange (consumers, then common) — route by JWT scp/aud
 *   d) IMAP.AccessAsUser.All scope (consumers, then common)
 *
 * Security boundaries:
 * - Only login.microsoftonline.com, graph.microsoft.com and
 *   outlook.office365.com:993 (TLS) are ever contacted.
 * - No password anywhere. Tokens/codes/bodies are never logged or stored;
 *   only the AADSTS error code is read from error_description.
 */

const GRAPH_SCOPE = "https://graph.microsoft.com/Mail.Read offline_access";
const IMAP_SCOPE = "https://outlook.office.com/IMAP.AccessAsUser.All offline_access";
const GRAPH_BASE = "https://graph.microsoft.com/v1.0";
const TIMEOUT_MS = 12_000;
const IMAP_TIMEOUT_MS = 15_000;
const MAX_MESSAGES = 20;
const BODY_CAP = 4000;

type Tenant = "consumers" | "common";
type Route = "graph" | "imap";

interface ExchangeAttempt {
  tenant: Tenant;
  scope?: string; // undefined = no-scope exchange
  route: Route | "by-claims";
}

const ATTEMPTS: ExchangeAttempt[] = [
  { tenant: "consumers", scope: GRAPH_SCOPE, route: "graph" },
  { tenant: "common", scope: GRAPH_SCOPE, route: "graph" },
  { tenant: "consumers", route: "by-claims" },
  { tenant: "common", route: "by-claims" },
  { tenant: "consumers", scope: IMAP_SCOPE, route: "imap" },
  { tenant: "common", scope: IMAP_SCOPE, route: "imap" },
];

/** AADSTS codes that mean the refresh token itself is dead. */
const DEAD_TOKEN_CODES = new Set([
  "AADSTS70000", // grant expired / revoked
  "AADSTS700082", // refresh token expired due to inactivity
  "AADSTS700084", // refresh token revoked (password changed / admin)
  "AADSTS50173", // fresh auth token needed (password changed)
  "AADSTS50057", // account disabled
  "AADSTS50034", // user does not exist
]);

/** AADSTS codes that mean scope/consent/client mismatch, token may be fine. */
const SCOPE_MISMATCH_CODES = new Set([
  "AADSTS65001", // consent not granted for scope
  "AADSTS70011", // invalid scope
  "AADSTS500011", // resource principal not found (wrong audience)
  "AADSTS900023", // tenant not found / wrong tenant
  "AADSTS700016", // application not found in tenant
  "AADSTS7000215", // invalid client secret (public client mismatch)
]);

export type TokenErrorKind = "expired" | "scope_mismatch" | "invalid";

/** Map a token-endpoint error to a kind. Pure — unit tested. */
export function classifyTokenError(error: string | undefined, aadsts: string | undefined): TokenErrorKind {
  if (aadsts && DEAD_TOKEN_CODES.has(aadsts)) return "expired";
  if (aadsts && SCOPE_MISMATCH_CODES.has(aadsts)) return "scope_mismatch";
  // invalid_grant without a known AADSTS code is ambiguous (scope mismatch
  // also surfaces as invalid_grant) — only call it expired when Microsoft
  // actually said so via a dead-token code above.
  if (error === "invalid_scope" || error === "consent_required") return "scope_mismatch";
  if (error === "invalid_grant") return "scope_mismatch";
  return "invalid";
}

/** Extract only the AADSTS code — never log the full description. */
export function aadstsCode(errorDescription: string | undefined): string | undefined {
  return errorDescription?.match(/AADSTS\d+/)?.[0];
}

/** Decode JWT payload claims (scp/aud routing only; token never logged). */
export function decodeClaims(accessToken: string): { scp?: string; aud?: string } {
  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return {};
    const json = Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    const claims = JSON.parse(json) as { scp?: unknown; aud?: unknown };
    return {
      scp: typeof claims.scp === "string" ? claims.scp : undefined,
      aud: typeof claims.aud === "string" ? claims.aud : undefined,
    };
  } catch {
    return {};
  }
}

/** Decide Graph vs IMAP from access-token claims. Pure — unit tested. */
export function routeFromClaims(claims: { scp?: string; aud?: string }): Route | null {
  const scp = (claims.scp ?? "").toLowerCase();
  const aud = (claims.aud ?? "").toLowerCase();
  if (scp.includes("mail.read") || aud.includes("graph.microsoft.com")) return "graph";
  if (scp.includes("imap.accessasuser.all") || aud.includes("outlook.office")) return "imap";
  return null;
}

interface ExchangeOutcome {
  accessToken?: string;
  route?: Route;
  kind?: TokenErrorKind;
  aadsts?: string;
  networkError?: boolean;
  rateLimited?: number;
}

async function exchangeOnce(
  attempt: ExchangeAttempt,
  refreshToken: string,
  clientId: string,
): Promise<ExchangeOutcome> {
  const body: Record<string, string> = {
    client_id: clientId,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  };
  if (attempt.scope) body.scope = attempt.scope;

  let res: Response;
  try {
    res = await fetch(`https://login.microsoftonline.com/${attempt.tenant}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return { networkError: true };
  }

  if (res.status === 429) {
    return { rateLimited: Number(res.headers.get("retry-after")) || 30 };
  }

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };

  if (!res.ok || !data.access_token) {
    const aadsts = aadstsCode(data.error_description);
    return { kind: classifyTokenError(data.error, aadsts), aadsts };
  }

  const route =
    attempt.route === "by-claims" ? routeFromClaims(decodeClaims(data.access_token)) : attempt.route;
  if (!route) {
    // Token exchanged but carries neither Graph nor IMAP mail scope.
    return { kind: "scope_mismatch" };
  }
  return { accessToken: data.access_token, route };
}

/** Shape raw mails into the mailbox list: newest first, capped, per-mail code. */
export function shapeMessages(
  inbox: MailMessage[],
  junk: MailMessage[],
): MailboxMessage[] {
  const tagged: MailboxMessage[] = [
    ...inbox.map((m) => ({ ...m, folder: "inbox" as const })),
    ...junk.map((m) => ({ ...m, folder: "junk" as const })),
  ];
  tagged.sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());
  return tagged.slice(0, MAX_MESSAGES).map((m) => {
    const bodyText = m.bodyText.slice(0, BODY_CAP);
    const top = extractCodes(
      `${m.subject}\n${bodyText || m.preview}`,
      `${m.fromName} ${m.fromAddress}`,
    )[0];
    return {
      ...m,
      bodyText,
      preview: (m.preview || bodyText).slice(0, 300),
      code: top && top.confidence !== "low" ? top.code : undefined,
    };
  });
}

function buildResult(
  email: string,
  messages: MailboxMessage[],
  filters: ExtractFilters,
): FetchResult {
  const match = extractFromMessages(messages, filters);
  const latest = messages[0];
  if (match) {
    const folder = (match.message as MailboxMessage).folder ?? "inbox";
    return {
      status: "success",
      email,
      code: match.candidate.code,
      otherCodes: match.otherCodes,
      confidence: match.candidate.confidence,
      sender: match.message.fromName || match.message.fromAddress,
      senderAddress: match.message.fromAddress,
      subject: match.message.subject,
      receivedAt: match.message.receivedAt,
      source: folder,
      preview: (match.message.bodyText || match.message.preview).slice(0, 2000),
      messages,
    };
  }
  return {
    status: "no_code",
    email,
    errorCode: "no_code_found",
    sender: latest ? latest.fromName || latest.fromAddress : undefined,
    senderAddress: latest?.fromAddress,
    subject: latest?.subject,
    receivedAt: latest?.receivedAt,
    source: latest?.folder ?? "inbox",
    preview: latest ? (latest.bodyText || latest.preview).slice(0, 2000) : undefined,
    messages,
  };
}

// ---------- Graph route ----------

interface GraphMessage {
  from?: { emailAddress?: { name?: string; address?: string } };
  subject?: string;
  receivedDateTime?: string;
  bodyPreview?: string;
  body?: { contentType?: string; content?: string };
}

async function fetchGraphFolder(
  accessToken: string,
  folder: "inbox" | "junkemail",
): Promise<{ messages?: MailMessage[]; status: number; retryAfterSeconds?: number }> {
  const params = new URLSearchParams({
    $top: String(MAX_MESSAGES),
    $select: "from,subject,receivedDateTime,bodyPreview,body",
    $orderby: "receivedDateTime desc",
  });
  const res = await fetch(`${GRAPH_BASE}/me/mailFolders/${folder}/messages?${params}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: 'outlook.body-content-type="text"',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });

  if (!res.ok) {
    return { status: res.status, retryAfterSeconds: Number(res.headers.get("retry-after")) || undefined };
  }

  const data = (await res.json().catch(() => ({}))) as { value?: GraphMessage[] };
  const messages: MailMessage[] = (data.value ?? []).map((m) => {
    const rawBody = m.body?.content ?? "";
    const bodyText =
      m.body?.contentType?.toLowerCase() === "html" ? htmlToText(rawBody) : rawBody.trim();
    return {
      fromName: m.from?.emailAddress?.name ?? "",
      fromAddress: m.from?.emailAddress?.address ?? "",
      subject: m.subject ?? "",
      receivedAt: m.receivedDateTime ?? new Date(0).toISOString(),
      preview: (m.bodyPreview ?? "").trim(),
      bodyText,
    };
  });
  return { messages, status: res.status };
}

async function fetchViaGraph(
  email: string,
  accessToken: string,
  filters: ExtractFilters,
): Promise<FetchResult> {
  let inbox: MailMessage[];
  try {
    const outcome = await fetchGraphFolder(accessToken, "inbox");
    if (outcome.status === 429) {
      return {
        status: "rate_limited",
        email,
        errorCode: "graph_rate_limited",
        retryAfterSeconds: outcome.retryAfterSeconds ?? 30,
      };
    }
    if (!outcome.messages) {
      return { status: "graph_error", email, errorCode: `graph_${outcome.status}` };
    }
    inbox = outcome.messages;
  } catch {
    return { status: "network_error", email, errorCode: "graph_network" };
  }

  let junk: MailMessage[] = [];
  try {
    const outcome = await fetchGraphFolder(accessToken, "junkemail");
    if (outcome.messages) junk = outcome.messages;
  } catch {
    // Junk is best-effort; inbox already succeeded.
  }

  return buildResult(email, shapeMessages(inbox, junk), filters);
}

// ---------- IMAP route ----------

async function fetchImapFolder(
  client: ImapFlow,
  path: string,
): Promise<MailMessage[]> {
  const lock = await client.getMailboxLock(path);
  try {
    const mailbox = client.mailbox;
    const exists = mailbox && typeof mailbox === "object" ? mailbox.exists : 0;
    if (!exists) return [];
    const start = Math.max(1, exists - MAX_MESSAGES + 1);
    const messages: MailMessage[] = [];
    for await (const msg of client.fetch(`${start}:*`, { source: true, internalDate: true })) {
      if (!msg.source) continue;
      const parsed = await simpleParser(msg.source).catch(() => null);
      if (!parsed) continue;
      const from = parsed.from?.value?.[0];
      const text = (parsed.text ?? (parsed.html ? htmlToText(parsed.html) : "")).trim();
      messages.push({
        fromName: from?.name ?? "",
        fromAddress: from?.address ?? "",
        subject: parsed.subject ?? "",
        receivedAt: new Date(parsed.date ?? msg.internalDate ?? 0).toISOString(),
        preview: text.slice(0, 300),
        bodyText: text,
      });
    }
    return messages.reverse(); // fetch is oldest→newest; we want newest first
  } finally {
    lock.release();
  }
}

async function fetchViaImap(
  email: string,
  accessToken: string,
  filters: ExtractFilters,
): Promise<FetchResult> {
  const client = new ImapFlow({
    host: "outlook.office365.com",
    port: 993,
    secure: true,
    auth: { user: email, accessToken }, // XOAUTH2
    logger: false, // never log — tokens/bodies must not reach logs
    disableAutoIdle: true,
    connectionTimeout: IMAP_TIMEOUT_MS,
    greetingTimeout: IMAP_TIMEOUT_MS,
    socketTimeout: IMAP_TIMEOUT_MS,
  });

  try {
    await client.connect();
    const inbox = await fetchImapFolder(client, "INBOX");

    let junk: MailMessage[] = [];
    try {
      const boxes = await client.list();
      const junkBox =
        boxes.find((b) => b.specialUse === "\\Junk") ??
        boxes.find((b) => /^(junk|spam|junk e-?mail)$/i.test(b.name));
      if (junkBox) junk = await fetchImapFolder(client, junkBox.path);
    } catch {
      // Junk is best-effort.
    }

    return buildResult(email, shapeMessages(inbox, junk), filters);
  } catch {
    return { status: "network_error", email, errorCode: "imap_network" };
  } finally {
    await client.logout().catch(() => client.close());
  }
}

// ---------- Entry point ----------

export async function fetchMailboxCode(input: {
  email: string;
  refreshToken: string;
  clientId: string;
  filters: ExtractFilters;
}): Promise<FetchResult> {
  const { email, filters } = input;
  let sawExpired = false;
  let sawScopeMismatch = false;
  let sawNetwork = false;
  let networkErrors = 0;
  const deadline = Date.now() + 25_000; // stay inside the 30s function limit

  for (const attempt of ATTEMPTS) {
    if (Date.now() > deadline || networkErrors >= 2) break;
    const outcome = await exchangeOnce(attempt, input.refreshToken, input.clientId);

    if (outcome.rateLimited) {
      return {
        status: "rate_limited",
        email,
        errorCode: "token_rate_limited",
        retryAfterSeconds: outcome.rateLimited,
      };
    }
    if (outcome.networkError) {
      sawNetwork = true;
      networkErrors++;
      continue;
    }
    if (!outcome.accessToken || !outcome.route) {
      if (outcome.kind === "expired") sawExpired = true;
      else if (outcome.kind === "scope_mismatch") sawScopeMismatch = true;
      continue;
    }

    const result =
      outcome.route === "graph"
        ? await fetchViaGraph(email, outcome.accessToken, filters)
        : await fetchViaImap(email, outcome.accessToken, filters);

    // A Graph 401/403 means the token lacks Mail.Read in practice —
    // keep trying the remaining exchange shapes (IMAP may still work).
    if (result.status === "graph_error" && /graph_40[13]/.test(result.errorCode ?? "")) {
      sawScopeMismatch = true;
      continue;
    }
    // IMAP auth/connection failure after a successful IMAP-scope exchange
    // is most often scope-related too; try remaining shapes, then report.
    if (result.errorCode === "imap_network" && attempt.route === "by-claims") {
      sawScopeMismatch = true;
      continue;
    }
    return result;
  }

  if (sawExpired && !sawScopeMismatch) {
    return { status: "token_expired", email, errorCode: "token_expired" };
  }
  if (sawScopeMismatch) {
    return { status: "token_scope_mismatch", email, errorCode: "token_scope_mismatch" };
  }
  if (sawExpired) {
    return { status: "token_expired", email, errorCode: "token_expired" };
  }
  if (sawNetwork) {
    return { status: "network_error", email, errorCode: "token_network" };
  }
  return { status: "invalid", email, errorCode: "token_rejected" };
}
