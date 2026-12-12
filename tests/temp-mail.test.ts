import { describe, expect, it } from "vitest";
import {
  normalizeList,
  normalizeMessage,
  parseNewMailbox,
  sanitizeText,
} from "@/lib/temp-mail";

describe("temp-mail provider normalization", () => {
  it("parses a new mailbox and rejects junk", () => {
    expect(
      parseNewMailbox({ email_addr: "abc@guerrillamailblock.com", sid_token: "tok123" }),
    ).toEqual({ address: "abc@guerrillamailblock.com", session: "tok123" });
    expect(parseNewMailbox({ email_addr: "not-an-email", sid_token: "x" })).toBeNull();
    expect(parseNewMailbox(null)).toBeNull();
  });

  it("list strips bodies and sanitizes HTML/entities", () => {
    const list = normalizeList({
      list: [
        {
          mail_id: 1,
          mail_from: "no-reply@example.com",
          mail_subject: "Your <b>code</b> &amp; link",
          mail_excerpt: "Code 123456",
          mail_date: "23:13:10",
          mail_read: 0,
          mail_body: "<script>alert(1)</script>secret body",
        },
        { mail_subject: "no id — dropped" },
      ],
    });
    expect(list).toHaveLength(1);
    expect(list[0].subject).toBe("Your code & link");
    expect(JSON.stringify(list)).not.toContain("secret body");
    expect(list[0].read).toBe(false);
  });

  it("message body is plain text, scripts removed, capped", () => {
    const msg = normalizeMessage({
      mail_id: "7",
      mail_from: "a@b.com",
      mail_subject: "Hi",
      mail_body: "<p>Hello</p><script>evil()</script>" + "x".repeat(30_000),
    });
    expect(msg?.body.startsWith("Hello")).toBe(true);
    expect(msg?.body).not.toContain("evil()");
    expect(msg!.body.length).toBeLessThanOrEqual(20_000);
  });

  it("sanitizeText handles non-strings", () => {
    expect(sanitizeText(undefined, 10)).toBe("");
    expect(sanitizeText(42, 10)).toBe("");
  });
});
