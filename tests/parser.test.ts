import { describe, expect, it } from "vitest";
import { buildFetchPayload, maskEmail, parseCredentialLines } from "@/lib/parser";

const CLIENT_ID = "123e4567-e89b-12d3-a456-426614174000";
const TOKEN = "M.C123_FAKE-refresh-token-value-for-tests-only-0123456789";

describe("parseCredentialLines", () => {
  it("parses the new format email|refresh_token|client_id", () => {
    const r = parseCredentialLines(`demo@hotmail.com|${TOKEN}|${CLIENT_ID}`);
    expect(r.accounts).toHaveLength(1);
    expect(r.accounts[0]).toMatchObject({
      email: "demo@hotmail.com",
      refreshToken: TOKEN,
      clientId: CLIENT_ID,
      passwordDropped: false,
    });
    expect(r.passwordDroppedCount).toBe(0);
    expect(r.accounts[0].password).toBeUndefined();
  });

  it("parses new format with recovery email", () => {
    const r = parseCredentialLines(`demo@outlook.com|${TOKEN}|${CLIENT_ID}|recovery@example.com`);
    expect(r.accounts).toHaveLength(1);
    expect(r.accounts[0].clientId).toBe(CLIENT_ID);
    expect(r.passwordDroppedCount).toBe(0);
  });

  it("keeps the legacy password in browser memory only, for the copy button", () => {
    const secret = "MySecretPassword123";
    const r = parseCredentialLines(`demo@hotmail.com|${secret}|${TOKEN}|${CLIENT_ID}`);
    expect(r.accounts).toHaveLength(1);
    expect(r.accounts[0].passwordDropped).toBe(true);
    expect(r.passwordDroppedCount).toBe(1);
    expect(r.accounts[0].password).toBe(secret);
  });

  it("keeps the legacy password when a recovery email is present", () => {
    const secret = "AnotherSecret99";
    const r = parseCredentialLines(`demo@live.com|${secret}|${TOKEN}|${CLIENT_ID}|rec@example.com`);
    expect(r.accounts).toHaveLength(1);
    expect(r.passwordDroppedCount).toBe(1);
    expect(r.accounts[0].password).toBe(secret);
  });

  it("buildFetchPayload never includes the password", () => {
    const secret = "MySecretPassword123";
    const r = parseCredentialLines(`demo@hotmail.com|${secret}|${TOKEN}|${CLIENT_ID}`);
    const payload = buildFetchPayload(r.accounts[0]);
    expect(payload).toEqual({
      email: "demo@hotmail.com",
      refreshToken: TOKEN,
      clientId: CLIENT_ID,
    });
    expect(JSON.stringify(payload)).not.toContain(secret);
    expect(payload).not.toHaveProperty("password");
  });

  it("handles bulk input, dedupes by email, and skips blank lines", () => {
    const input = [
      `a@hotmail.com|${TOKEN}|${CLIENT_ID}`,
      "",
      `b@outlook.com|pw123456|${TOKEN}|${CLIENT_ID}`,
      `A@hotmail.com|${TOKEN}|${CLIENT_ID}`,
      "   ",
    ].join("\n");
    const r = parseCredentialLines(input);
    expect(r.accounts.map((a) => a.email)).toEqual(["a@hotmail.com", "b@outlook.com"]);
    expect(r.duplicates).toBe(1);
    expect(r.passwordDroppedCount).toBe(1);
  });

  it("rejects invalid email, token and client id with line numbers", () => {
    const input = [
      `not-an-email|${TOKEN}|${CLIENT_ID}`,
      `ok@hotmail.com|short|${CLIENT_ID}`,
      `ok2@hotmail.com|${TOKEN}|not-a-uuid`,
      "only|two",
    ].join("\n");
    const r = parseCredentialLines(input);
    expect(r.accounts).toHaveLength(0);
    expect(r.errors.map((e) => e.line)).toEqual([1, 2, 3, 4]);
  });

  it("caps at 50 lines", () => {
    const input = Array.from({ length: 55 }, (_, i) => `user${i}@hotmail.com|${TOKEN}|${CLIENT_ID}`).join("\n");
    const r = parseCredentialLines(input);
    expect(r.accounts).toHaveLength(50);
    expect(r.errors.filter((e) => e.reason === "too_many")).toHaveLength(5);
  });

  it("trims whitespace around fields", () => {
    const r = parseCredentialLines(`  demo@hotmail.com | ${TOKEN} | ${CLIENT_ID}  `);
    expect(r.accounts).toHaveLength(1);
    expect(r.accounts[0].email).toBe("demo@hotmail.com");
  });
});

describe("maskEmail", () => {
  it("masks the local part", () => {
    expect(maskEmail("pranto@hotmail.com")).toBe("pr****@hotmail.com");
  });
});
