import { describe, expect, it } from "vitest";
import type { ParsedAccount } from "@/lib/parser";
import {
  MAX_SAVED_ACCOUNTS,
  mergeSavedAccounts,
  parseSavedAccounts,
  savedAccountLine,
  toSavedAccount,
} from "@/lib/saved-accounts";

const parsed = (email: string, extra: Partial<ParsedAccount> = {}): ParsedAccount => ({
  email,
  refreshToken: "t".repeat(40),
  clientId: "9e5f94bc-e8a4-4e73-b8be-63364c29d753",
  line: 1,
  passwordDropped: false,
  ...extra,
});

describe("saved accounts", () => {
  it("rebuilds legacy and new format lines", () => {
    expect(savedAccountLine(toSavedAccount(parsed("a@hotmail.com", { password: "pw1" })))).toBe(
      `a@hotmail.com|pw1|${"t".repeat(40)}|9e5f94bc-e8a4-4e73-b8be-63364c29d753`,
    );
    expect(savedAccountLine(toSavedAccount(parsed("a@hotmail.com")))).toBe(
      `a@hotmail.com|${"t".repeat(40)}|9e5f94bc-e8a4-4e73-b8be-63364c29d753`,
    );
  });

  it("merges by email, fresh entry replaces old, newest first", () => {
    const existing = [toSavedAccount(parsed("a@hotmail.com"), 100)];
    const merged = mergeSavedAccounts(
      existing,
      [parsed("b@hotmail.com"), parsed("A@hotmail.com", { password: "new" })],
      200,
    );
    expect(merged).toHaveLength(2);
    expect(merged[0].savedAt).toBe(200);
    expect(merged.find((m) => m.email.toLowerCase() === "a@hotmail.com")?.password).toBe("new");
  });

  it("caps the list", () => {
    const many = Array.from({ length: 80 }, (_, i) => parsed(`u${i}@hotmail.com`));
    expect(mergeSavedAccounts([], many)).toHaveLength(MAX_SAVED_ACCOUNTS);
  });

  it("parses stored JSON defensively", () => {
    expect(parseSavedAccounts(null)).toEqual([]);
    expect(parseSavedAccounts("not json")).toEqual([]);
    expect(parseSavedAccounts("{}")).toEqual([]);
    const good = toSavedAccount(parsed("a@hotmail.com"), 123);
    expect(parseSavedAccounts(JSON.stringify([good, { email: "x" }, 42]))).toEqual([good]);
  });
});
