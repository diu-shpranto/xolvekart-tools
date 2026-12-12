import { describe, expect, it } from "vitest";
import { filterMessages, messageMatchesQuery } from "@/lib/mail-search";
import type { MailboxMessage } from "@/lib/types";

// Fake messages only — no real mail.
function msg(partial: Partial<MailboxMessage>): MailboxMessage {
  return {
    fromName: "",
    fromAddress: "",
    subject: "",
    receivedAt: "2026-12-13T00:00:00.000Z",
    preview: "",
    bodyText: "",
    folder: "inbox",
    ...partial,
  };
}

const MESSAGES: MailboxMessage[] = [
  msg({
    fromName: "Facebook",
    fromAddress: "security@facebookmail.com",
    subject: "Your confirmation code",
    preview: "Use 123456 to confirm",
    bodyText: "Hello, your Facebook confirmation code is 123456.",
  }),
  msg({
    fromName: "Netflix",
    fromAddress: "info@netflix.example",
    subject: "New sign-in to your account",
    preview: "A new device signed in",
    bodyText: "We noticed a sign-in from a new device.",
    folder: "junk",
  }),
  msg({
    fromName: "বিকাশ",
    fromAddress: "noreply@bkash.example",
    subject: "আপনার OTP",
    preview: "OTP কোডটি কারো সাথে শেয়ার করবেন না",
    bodyText: "আপনার এককালীন পাসওয়ার্ড 654321।",
  }),
];

describe("filterMessages", () => {
  it("returns all messages for an empty or whitespace query", () => {
    expect(filterMessages(MESSAGES, "")).toHaveLength(3);
    expect(filterMessages(MESSAGES, "   ")).toHaveLength(3);
  });

  it("matches sender name case-insensitively", () => {
    expect(filterMessages(MESSAGES, "facebook")).toEqual([MESSAGES[0]]);
    expect(filterMessages(MESSAGES, "NETFLIX")).toEqual([MESSAGES[1]]);
  });

  it("matches sender address", () => {
    expect(filterMessages(MESSAGES, "security@facebookmail")).toEqual([MESSAGES[0]]);
    expect(filterMessages(MESSAGES, "BKASH.EXAMPLE")).toEqual([MESSAGES[2]]);
  });

  it("matches subject", () => {
    expect(filterMessages(MESSAGES, "confirmation")).toEqual([MESSAGES[0]]);
    expect(filterMessages(MESSAGES, "sign-in")).toEqual([MESSAGES[1]]);
  });

  it("matches preview and body keyword", () => {
    expect(filterMessages(MESSAGES, "new device")).toEqual([MESSAGES[1]]);
    expect(filterMessages(MESSAGES, "654321")).toEqual([MESSAGES[2]]);
  });

  it("matches Bangla text and trims the query", () => {
    expect(filterMessages(MESSAGES, "  বিকাশ  ")).toEqual([MESSAGES[2]]);
    expect(filterMessages(MESSAGES, "শেয়ার")).toEqual([MESSAGES[2]]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(filterMessages(MESSAGES, "amazon")).toEqual([]);
  });

  it("does not mutate the input and tolerates missing fields", () => {
    const sparse = [{ subject: "Hello" }, {}];
    expect(filterMessages(sparse, "hello")).toEqual([sparse[0]]);
    expect(filterMessages(sparse, "")).toEqual(sparse);
    expect(messageMatchesQuery({}, "x")).toBe(false);
    expect(messageMatchesQuery({}, "")).toBe(true);
  });
});
