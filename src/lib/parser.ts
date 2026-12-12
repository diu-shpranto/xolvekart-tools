/**
 * Credential-line parser. Runs in the BROWSER.
 *
 * Accepted formats (one account per line):
 *   email|refresh_token|client_id
 *   email|refresh_token|client_id|recovery_email
 *   email|password|refresh_token|client_id            (legacy)
 *   email|password|refresh_token|client_id|recovery    (legacy)
 *
 * Legacy password fields stay ONLY in browser memory (ParsedAccount.password)
 * so the user can copy email/password separately. The password is never
 * sent to the API (see buildFetchPayload), never stored, never logged,
 * and disappears when the pasted text is cleared.
 */

export interface ParsedAccount {
  email: string;
  refreshToken: string;
  clientId: string;
  line: number;
  /** Legacy password, browser-memory only for the copy button. Never sent/stored. */
  password?: string;
  /** True when the line carried a legacy password (kept in browser only). */
  passwordDropped: boolean;
}

export interface ParseError {
  line: number;
  reason: "invalid_email" | "invalid_client_id" | "invalid_token" | "bad_format" | "too_many";
}

export interface ParseResult {
  accounts: ParsedAccount[];
  errors: ParseError[];
  duplicates: number;
  passwordDroppedCount: number;
  totalLines: number;
}

export const MAX_LINES = 50;

const EMAIL_RE = /^[^\s@|]+@[^\s@|]+\.[^\s@|]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export function isClientId(value: string): boolean {
  return UUID_RE.test(value.trim());
}

function isToken(value: string): boolean {
  const t = value.trim();
  return t.length >= 20 && !/\s/.test(t);
}

export function parseCredentialLines(input: string): ParseResult {
  const accounts: ParsedAccount[] = [];
  const errors: ParseError[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  let passwordDroppedCount = 0;

  const rawLines = input.split(/\r?\n/);
  const nonEmpty = rawLines
    .map((text, i) => ({ text: text.trim(), line: i + 1 }))
    .filter((l) => l.text.length > 0);

  nonEmpty.forEach(({ text, line }, index) => {
    if (index >= MAX_LINES) {
      errors.push({ line, reason: "too_many" });
      return;
    }

    const parts = text.split("|").map((p) => p.trim());
    let email = "";
    let token = "";
    let clientId = "";
    let passwordDropped = false;
    let password: string | undefined;

    if (parts.length === 3) {
      [email, token, clientId] = parts;
    } else if (parts.length === 4) {
      // Ambiguous: legacy email|password|token|client_id
      //        or  new    email|token|client_id|recovery_email
      // The client_id is a UUID — its position tells us which format it is.
      if (isClientId(parts[3])) {
        email = parts[0];
        // parts[1] is the legacy password: browser memory only, never sent.
        password = parts[1] || undefined;
        token = parts[2];
        clientId = parts[3];
        passwordDropped = true;
      } else if (isClientId(parts[2]) && isEmail(parts[3])) {
        [email, token, clientId] = parts;
      } else {
        errors.push({ line, reason: "bad_format" });
        return;
      }
    } else if (parts.length === 5) {
      // Legacy with recovery email. parts[1] = password (browser only).
      if (!isClientId(parts[3])) {
        errors.push({ line, reason: "invalid_client_id" });
        return;
      }
      email = parts[0];
      password = parts[1] || undefined;
      token = parts[2];
      clientId = parts[3];
      passwordDropped = true;
    } else {
      errors.push({ line, reason: "bad_format" });
      return;
    }

    if (!isEmail(email)) {
      errors.push({ line, reason: "invalid_email" });
      return;
    }
    if (!isToken(token)) {
      errors.push({ line, reason: "invalid_token" });
      return;
    }
    if (!isClientId(clientId)) {
      errors.push({ line, reason: "invalid_client_id" });
      return;
    }

    const key = email.toLowerCase();
    if (seen.has(key)) {
      duplicates += 1;
      return;
    }
    seen.add(key);
    if (passwordDropped) passwordDroppedCount += 1;
    accounts.push({ email, refreshToken: token, clientId, line, password, passwordDropped });
  });

  return { accounts, errors, duplicates, passwordDroppedCount, totalLines: nonEmpty.length };
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const head = local.slice(0, 2);
  return `${head}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

/**
 * The ONLY shape sent to /api/fetch. Explicit field pick — the legacy
 * password (browser-memory copy feature) can never leak into the payload.
 */
export function buildFetchPayload(account: ParsedAccount): {
  email: string;
  refreshToken: string;
  clientId: string;
} {
  return {
    email: account.email,
    refreshToken: account.refreshToken,
    clientId: account.clientId,
  };
}
