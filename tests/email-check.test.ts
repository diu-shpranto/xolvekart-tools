import { describe, expect, it } from "vitest";
import {
  MAX_EMAILS,
  buildResult,
  chunkEmails,
  filterByStatus,
  providerOf,
  filterResults,
  groupResults,
  groupToCsv,
  invalidEmails,
  isDisposableDomain,
  isGmailDomain,
  isRoleAddress,
  parseBulkEmails,
  parseEmail,
  resultsToText,
  summarize,
  validEmails,
} from "@/lib/email-check";

describe("parseEmail", () => {
  it("accepts normal addresses and lowercases the domain", () => {
    expect(parseEmail("Rahim.Uddin@Gmail.COM")).toEqual({
      email: "Rahim.Uddin@Gmail.COM",
      local: "Rahim.Uddin",
      domain: "gmail.com",
    });
    expect(parseEmail("info+bd@shop.com.bd")?.domain).toBe("shop.com.bd");
  });

  it("rejects bad formats", () => {
    for (const bad of [
      "",
      "no-at-sign",
      "two@@gmail.com",
      "@gmail.com",
      "user@",
      "user@gmail",
      "user@.gmail.com",
      "user@gmail..com",
      ".user@gmail.com",
      "user.@gmail.com",
      "us..er@gmail.com",
      "user name@gmail.com",
      "user@gmail.c",
      "user@-gmail.com",
      "user@gmail-.com",
      `${"a".repeat(65)}@gmail.com`,
    ]) {
      expect(parseEmail(bad), bad).toBeNull();
    }
  });
});

describe("domain helpers", () => {
  it("detects Gmail and Googlemail", () => {
    expect(isGmailDomain("gmail.com")).toBe(true);
    expect(isGmailDomain("googlemail.com")).toBe(true);
    expect(isGmailDomain("gmail.com.evil.com")).toBe(false);
    expect(isGmailDomain("hotmail.com")).toBe(false);
  });

  it("detects disposable domains", () => {
    expect(isDisposableDomain("mailinator.com")).toBe(true);
    expect(isDisposableDomain("yopmail.com")).toBe(true);
    expect(isDisposableDomain("gmail.com")).toBe(false);
  });

  it("detects role addresses, ignoring +tags and case", () => {
    expect(isRoleAddress("admin")).toBe(true);
    expect(isRoleAddress("Support+BD")).toBe(true);
    expect(isRoleAddress("no-reply")).toBe(true);
    expect(isRoleAddress("rahim")).toBe(false);
  });
});

describe("parseBulkEmails", () => {
  it("splits lines/commas, dedupes case-insensitively", () => {
    const { emails, duplicates, truncated } = parseBulkEmails(
      "a@gmail.com\nB@x.com, a@Gmail.com; c@y.com\n\n",
    );
    expect(emails).toEqual(["a@gmail.com", "B@x.com", "c@y.com"]);
    expect(duplicates).toBe(1);
    expect(truncated).toBe(false);
  });

  it("caps at MAX_EMAILS (300)", () => {
    const input = Array.from({ length: 350 }, (_, i) => `user${i}@gmail.com`).join("\n");
    const { emails, truncated } = parseBulkEmails(input);
    expect(MAX_EMAILS).toBe(300);
    expect(emails).toHaveLength(300);
    expect(truncated).toBe(true);
  });
});

describe("buildResult", () => {
  it("ok when format valid and MX exists", () => {
    const r = buildResult("rahim@gmail.com", ["gmail-smtp-in.l.google.com"]);
    expect(r.status).toBe("ok");
    expect(r.isGmail).toBe(true);
    expect(r.mxHosts).toEqual(["gmail-smtp-in.l.google.com"]);
  });

  it("invalid_format wins regardless of MX", () => {
    expect(buildResult("bad@", ["mx.example.com"]).status).toBe("invalid_format");
  });

  it("no_mx for empty MX and for null MX", () => {
    expect(buildResult("a@nope.example.com", []).status).toBe("no_mx");
    expect(buildResult("a@nope.example.com", ["."]).status).toBe("no_mx");
  });

  it("disposable when MX exists on a throwaway domain", () => {
    const r = buildResult("x@mailinator.com", ["mail.mailinator.com"]);
    expect(r.status).toBe("disposable");
    expect(r.isDisposable).toBe(true);
  });

  it("mx_unknown when DNS check failed (null)", () => {
    expect(buildResult("a@gmail.com", null).status).toBe("mx_unknown");
  });

  it("flags role addresses", () => {
    expect(buildResult("support@shop.com", ["mx.shop.com"]).isRole).toBe(true);
  });
});

describe("summary and lists", () => {
  const results = [
    buildResult("a@gmail.com", ["mx.google.com"]),
    buildResult("info@shop.com", ["mx.shop.com"]),
    buildResult("x@mailinator.com", ["mx.mailinator.com"]),
    buildResult("bad@", null),
    buildResult("a@nope.example.com", []),
    buildResult("b@unknown.example.com", null),
  ];

  it("summarizes counts", () => {
    expect(summarize(results)).toEqual({
      total: 6,
      ok: 2,
      invalidFormat: 1,
      noMx: 1,
      disposable: 1,
      mxUnknown: 1,
      gmail: 1,
      role: 1,
      providers: { gmail: 1, microsoft: 0, yahoo: 0, other: 5 },
      account: { live: 0, verify: 0, disabled: 0, unregistered: 0, unknown: 0 },
    });
  });

  it("valid list includes disposable, invalid list is format+no_mx", () => {
    expect(validEmails(results)).toEqual([
      "a@gmail.com",
      "info@shop.com",
      "x@mailinator.com",
    ]);
    expect(invalidEmails(results)).toEqual(["bad@", "a@nope.example.com"]);
  });

  it("text report is honest about Gmail status", () => {
    const text = resultsToText(results);
    expect(text).toContain("a@gmail.com\tOK (format + MX)\tgmail");
    expect(text).toContain("only format & MX are checked");
    expect(text).not.toMatch(/	(DISABLED|VERIFY)/i);
  });

  it("search filter matches email substring case-insensitively", () => {
    expect(filterResults(results, "GMAIL").map((r) => r.email)).toEqual([
      "a@gmail.com",
    ]);
    expect(filterResults(results, "  ")).toHaveLength(6);
    expect(filterResults(results, "zzz")).toHaveLength(0);
  });
});

describe("provider type", () => {
  it("classifies gmail/microsoft/yahoo/other by domain", () => {
    expect(providerOf("gmail.com")).toBe("gmail");
    expect(providerOf("googlemail.com")).toBe("gmail");
    expect(providerOf("outlook.com")).toBe("microsoft");
    expect(providerOf("hotmail.com")).toBe("microsoft");
    expect(providerOf("live.com")).toBe("microsoft");
    expect(providerOf("yahoo.com")).toBe("yahoo");
    expect(providerOf("ymail.com")).toBe("yahoo");
    expect(providerOf("company.com.bd")).toBe("other");
    expect(buildResult("a@hotmail.com", ["mx"]).provider).toBe("microsoft");
    expect(buildResult("bad@", null).provider).toBe("other");
  });
});

describe("chunking and status filter", () => {
  it("chunks into 25s preserving order", () => {
    const items = Array.from({ length: 60 }, (_, i) => i);
    expect(chunkEmails(items, 25).map((c) => c.length)).toEqual([25, 25, 10]);
    expect(chunkEmails([], 25)).toEqual([]);
  });

  it("filters by status and by account status", () => {
    const results = [
      buildResult("a@gmail.com", ["mx"]),
      buildResult("x@mailinator.com", ["mx"]),
      buildResult("bad@", null),
    ];
    results[0].accountStatus = "live";
    expect(filterByStatus(results, "all")).toHaveLength(3);
    expect(filterByStatus(results, "ok").map((r) => r.email)).toEqual(["a@gmail.com"]);
    expect(filterByStatus(results, "disposable")).toHaveLength(1);
    expect(filterByStatus(results, "live").map((r) => r.email)).toEqual(["a@gmail.com"]);
    expect(filterByStatus(results, "disabled")).toHaveLength(0);
  });
});

describe("groupResults + groupToCsv", () => {
  const mk = (email: string, mx: string[] | null) => buildResult(email, mx);
  it("groups valid/invalid/disposable/unknown, omits empty, never says live", () => {
    const groups = groupResults([
      mk("a@gmail.com", ["gmail-smtp-in.l.google.com"]),
      mk("bad-format@", null),
      mk("x@nonexistent-xyz.com", []),
      mk("t@mailinator.com", ["mail.mailinator.com"]),
      mk("u@company.com", null),
    ]);
    expect(groups.map((g) => g.key)).toEqual([
      "valid",
      "disposable",
      "unknown",
      "invalid",
    ]);
    expect(groups.find((g) => g.key === "invalid")!.results).toHaveLength(2);
  });
  it("uses live/verify/disabled only when accountStatus data exists", () => {
    const live = { ...mk("a@gmail.com", ["mx"]), accountStatus: "live" as const };
    const disabled = { ...mk("b@gmail.com", ["mx"]), accountStatus: "disabled" as const };
    const plain = mk("c@company.com", ["mx"]);
    const groups = groupResults([live, disabled, plain]);
    expect(groups.map((g) => g.key)).toEqual(["live", "valid", "disabled"]);
  });
  it("CSV has header, quoted fields, CRLF", () => {
    const [group] = groupResults([mk("info@shop.com", ["mx.shop.com"])]);
    const csv = groupToCsv(group);
    expect(csv).toContain("email,status,provider,notes\r\n");
    expect(csv).toContain('"info@shop.com","ok","other","role address"');
  });
});
