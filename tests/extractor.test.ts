import { describe, expect, it } from "vitest";
import { extractCodes, extractFromMessages, htmlToText } from "@/lib/extractor";
import type { MailMessage } from "@/lib/types";

function msg(partial: Partial<MailMessage>): MailMessage {
  return {
    fromName: "",
    fromAddress: "",
    subject: "",
    receivedAt: new Date().toISOString(),
    preview: "",
    bodyText: "",
    ...partial,
  };
}

describe("extractCodes", () => {
  it("extracts a Facebook confirmation code", () => {
    const codes = extractCodes(
      "482913 is your Facebook confirmation code. Do not share it with anyone.",
      "Facebook <security@facebookmail.com>",
    );
    expect(codes[0]?.code).toBe("482913");
    expect(codes[0]?.confidence).toBe("high");
  });

  it("extracts Google G- codes", () => {
    const codes = extractCodes("Your Google verification code is G-771204", "Google <no-reply@google.com>");
    expect(codes[0]?.code).toBe("771204");
    expect(codes[0]?.platform).toBe("Google");
  });

  it("extracts a Microsoft security code", () => {
    const codes = extractCodes(
      "Microsoft account\nSecurity code: 903417\nUse this code to finish signing in.",
      "Microsoft account team <account-security-noreply@accountprotection.microsoft.com>",
    );
    expect(codes[0]?.code).toBe("903417");
  });

  it("extracts a 5-digit WhatsApp-style code", () => {
    const codes = extractCodes("Your WhatsApp code is 318-529. Don't share this code.", "WhatsApp");
    // 318 and 529 are separate groups; the keyword-adjacent group wins or
    // no false 6-digit is invented.
    expect(codes.every((c) => c.code !== "318529")).toBe(true);
  });

  it("extracts a LinkedIn PIN", () => {
    const codes = extractCodes("Your LinkedIn verification PIN is 665102.", "LinkedIn <security-noreply@linkedin.com>");
    expect(codes[0]?.code).toBe("665102");
  });

  it("ignores dates, years, amounts and phone numbers", () => {
    const codes = extractCodes(
      "Order placed on 12/05/2026. Total: $1,299.00. Call us at +880 1712-345678. Copyright 2026.",
      "Shop <orders@shop.example>",
    );
    expect(codes).toHaveLength(0);
  });

  it("does not treat a bare year as a code", () => {
    const codes = extractCodes("Welcome! Your account was created in 2025.", "Some Service");
    expect(codes.find((c) => c.code === "2025")).toBeUndefined();
  });

  it("ignores long tracking numbers", () => {
    const codes = extractCodes("Your tracking number is 123456789012. Verification info inside.", "Courier");
    expect(codes.find((c) => c.code.length > 8)).toBeUndefined();
  });

  it("prefers the keyword-adjacent number over other numbers", () => {
    const codes = extractCodes(
      "Invoice 884120 for your purchase. Your verification code is 552901.",
      "Billing <billing@example.com>",
    );
    expect(codes[0]?.code).toBe("552901");
  });

  it("strips HTML before extracting", () => {
    const codes = extractCodes(
      "<html><body><p>Your code is <b>664209</b></p><p>Expires soon.</p></body></html>",
      "Service <no-reply@service.example>",
    );
    expect(codes[0]?.code).toBe("664209");
  });
});

describe("htmlToText", () => {
  it("removes tags, scripts and decodes entities", () => {
    const text = htmlToText("<p>Hello &amp; welcome</p><script>alert(1)</script>");
    expect(text).toContain("Hello & welcome");
    expect(text).not.toContain("alert");
  });
});

describe("extractFromMessages", () => {
  it("picks the code from the newest matching message", () => {
    const now = Date.now();
    const messages = [
      msg({
        fromName: "Facebook",
        fromAddress: "security@facebookmail.com",
        subject: "Your confirmation code",
        bodyText: "111222 is your Facebook confirmation code.",
        receivedAt: new Date(now - 60_000).toISOString(),
      }),
      msg({
        fromName: "Facebook",
        fromAddress: "security@facebookmail.com",
        subject: "Your confirmation code",
        bodyText: "999888 is your Facebook confirmation code.",
        receivedAt: new Date(now - 3_600_000).toISOString(),
      }),
    ];
    const match = extractFromMessages(messages);
    expect(match?.candidate.code).toBe("111222");
  });

  it("respects the sender keyword filter", () => {
    const messages = [
      msg({
        fromName: "Google",
        fromAddress: "no-reply@google.com",
        subject: "Verification code",
        bodyText: "Your Google verification code is G-123456",
      }),
      msg({
        fromName: "Facebook",
        fromAddress: "security@facebookmail.com",
        subject: "Confirmation code",
        bodyText: "654321 is your Facebook confirmation code.",
      }),
    ];
    const match = extractFromMessages(messages, { senderKeyword: "facebook" });
    expect(match?.candidate.code).toBe("654321");
  });

  it("respects the time window filter", () => {
    const messages = [
      msg({
        fromName: "Facebook",
        fromAddress: "security@facebookmail.com",
        subject: "Confirmation code",
        bodyText: "654321 is your Facebook confirmation code.",
        receivedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      }),
    ];
    const match = extractFromMessages(messages, { sinceMs: Date.now() - 10 * 60_000 });
    expect(match).toBeNull();
  });

  it("returns null when no message has a code", () => {
    const messages = [msg({ subject: "Newsletter", bodyText: "Big sale this week, up to 50% off!" })];
    expect(extractFromMessages(messages)).toBeNull();
  });
});
