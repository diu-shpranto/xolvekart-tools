/**
 * Saved account lines for the Accounts tab.
 *
 * Stored ONLY in the visitor's browser localStorage (never sent to the
 * server except the token/clientId of a fetch the user starts, exactly
 * like a freshly pasted line; the password is never sent at all).
 * Pure helpers so storage shape/merging can be unit-tested.
 */
import type { ParsedAccount } from "./parser";

export const SAVED_ACCOUNTS_KEY = "xolvemail_saved_accounts_v1";
export const MAX_SAVED_ACCOUNTS = 50;

export interface SavedAccount {
  email: string;
  password?: string;
  refreshToken: string;
  clientId: string;
  savedAt: number;
}

export function toSavedAccount(account: ParsedAccount, now = Date.now()): SavedAccount {
  return {
    email: account.email,
    ...(account.password ? { password: account.password } : {}),
    refreshToken: account.refreshToken,
    clientId: account.clientId,
    savedAt: now,
  };
}

/** Rebuild the paste-able line (legacy format when a password was saved). */
export function savedAccountLine(account: SavedAccount): string {
  return account.password
    ? `${account.email}|${account.password}|${account.refreshToken}|${account.clientId}`
    : `${account.email}|${account.refreshToken}|${account.clientId}`;
}

/**
 * Merge newly parsed accounts into the saved list: same email replaces the
 * old entry (fresh token wins), newest first, capped at MAX_SAVED_ACCOUNTS.
 */
export function mergeSavedAccounts(
  existing: readonly SavedAccount[],
  incoming: readonly ParsedAccount[],
  now = Date.now(),
): SavedAccount[] {
  const byEmail = new Map<string, SavedAccount>();
  for (const account of existing) byEmail.set(account.email.toLowerCase(), account);
  for (const account of incoming) {
    byEmail.set(account.email.toLowerCase(), toSavedAccount(account, now));
  }
  return [...byEmail.values()]
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, MAX_SAVED_ACCOUNTS);
}

function isSavedAccount(value: unknown): value is SavedAccount {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.email === "string" &&
    v.email.includes("@") &&
    typeof v.refreshToken === "string" &&
    v.refreshToken.length >= 20 &&
    typeof v.clientId === "string" &&
    v.clientId.length > 0 &&
    (v.password === undefined || typeof v.password === "string") &&
    typeof v.savedAt === "number"
  );
}

/** Parse localStorage content defensively — bad data yields an empty list. */
export function parseSavedAccounts(raw: string | null): SavedAccount[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(isSavedAccount).slice(0, MAX_SAVED_ACCOUNTS);
  } catch {
    return [];
  }
}
