import { extractFromMessages, htmlToText, type ExtractFilters } from "./extractor";
import type { FetchResult, MailMessage } from "./types";

/**
 * Microsoft Graph fetch for ONE mailbox.
 *
 * Security boundaries:
 * - Only login.microsoftonline.com and graph.microsoft.com are ever called.
 * - Only the client_id supplied WITH the token is used (no FOCI, no other
 *   client IDs, no password anywhere).
 * - Tokens/codes/bodies are never logged and never stored.
 */

const TOKEN_URL = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token";
const GRAPH_BASE = "https://graph.microsoft.com/v1.0";
const TIMEOUT_MS = 12_000;

interface TokenOutcome {
  accessToken?: string;
  error?: FetchResult;
}

async function exchangeToken(
  email: string,
  refreshToken: string,
  clientId: string,
): Promise<TokenOutcome> {
  let res: Response;
  try {
    res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        scope: "https://graph.microsoft.com/Mail.Read offline_access",
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return { error: { status: "network_error", email, errorCode: "token_network" } };
  }

  if (res.status === 429) {
    return {
      error: {
        status: "rate_limited",
        email,
        errorCode: "token_rate_limited",
        retryAfterSeconds: Number(res.headers.get("retry-after")) || 30,
      },
    };
  }

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
  };

  if (!res.ok || !data.access_token) {
    // invalid_grant = refresh token expired / revoked / password changed.
    const expired = data.error === "invalid_grant";
    return {
      error: {
        status: expired ? "token_expired" : "invalid",
        email,
        errorCode: expired ? "token_expired" : "token_rejected",
      },
    };
  }
  return { accessToken: data.access_token };
}

interface GraphMessage {
  from?: { emailAddress?: { name?: string; address?: string } };
  subject?: string;
  receivedDateTime?: string;
  bodyPreview?: string;
  body?: { contentType?: string; content?: string };
}

async function fetchFolder(
  accessToken: string,
  folder: "inbox" | "junkemail",
): Promise<{ messages?: MailMessage[]; status: number; retryAfterSeconds?: number }> {
  const params = new URLSearchParams({
    $top: "20",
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
      bodyText: bodyText.slice(0, 8000),
    };
  });
  return { messages, status: res.status };
}

export async function fetchMailboxCode(input: {
  email: string;
  refreshToken: string;
  clientId: string;
  filters: ExtractFilters;
}): Promise<FetchResult> {
  const { email, filters } = input;
  const token = await exchangeToken(email, input.refreshToken, input.clientId);
  if (token.error || !token.accessToken) {
    return token.error ?? { status: "invalid", email, errorCode: "token_rejected" };
  }

  const folders: Array<{ id: "inbox" | "junkemail"; label: "inbox" | "junk" }> = [
    { id: "inbox", label: "inbox" },
    { id: "junkemail", label: "junk" },
  ];

  let latest: MailMessage | undefined;

  for (const folder of folders) {
    let outcome: Awaited<ReturnType<typeof fetchFolder>>;
    try {
      outcome = await fetchFolder(token.accessToken, folder.id);
    } catch {
      return { status: "network_error", email, errorCode: "graph_network" };
    }

    if (outcome.status === 429) {
      return {
        status: "rate_limited",
        email,
        errorCode: "graph_rate_limited",
        retryAfterSeconds: outcome.retryAfterSeconds ?? 30,
      };
    }
    if (!outcome.messages) {
      if (folder.id === "inbox") {
        return { status: "graph_error", email, errorCode: `graph_${outcome.status}` };
      }
      continue;
    }

    latest = latest ?? outcome.messages[0];
    const match = extractFromMessages(outcome.messages, filters);
    if (match) {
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
        source: folder.label,
        preview: (match.message.bodyText || match.message.preview).slice(0, 2000),
      };
    }
  }

  return {
    status: "no_code",
    email,
    errorCode: "no_code_found",
    sender: latest ? latest.fromName || latest.fromAddress : undefined,
    senderAddress: latest?.fromAddress,
    subject: latest?.subject,
    receivedAt: latest?.receivedAt,
    source: "inbox",
    preview: latest ? (latest.bodyText || latest.preview).slice(0, 2000) : undefined,
  };
}
