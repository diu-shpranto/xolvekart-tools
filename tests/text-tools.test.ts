import { describe, expect, it } from "vitest";
import {
  checkDisposable,
  dedupeLines,
  extractEmails,
  isValidDomain,
  normalizeDomainInput,
  parseBulkDomains,
} from "@/lib/text-tools";

describe("extractEmails", () => {
  it("extracts valid emails from free text and lowercases domains", () => {
    const r = extractEmails(
      "Mail Rahim@Gmail.COM or info@shop.com.bd, not bad-format@ or a@b",
    );
    expect(r.emails).toEqual(["Rahim@gmail.com", "info@shop.com.bd"]);
    expect(r.totalFound).toBe(2);
  });

  it("dedupes case-insensitively by default, keeping first occurrence", () => {
    const r = extractEmails("a@x.com b@y.com A@X.com a@x.com");
    expect(r.emails).toEqual(["a@x.com", "b@y.com"]);
    expect(r.totalFound).toBe(4);
    expect(r.duplicatesRemoved).toBe(2);
  });

  it("keeps duplicates when dedupe is off", () => {
    const r = extractEmails("a@x.com a@x.com", { dedupe: false });
    expect(r.emails).toEqual(["a@x.com", "a@x.com"]);
    expect(r.duplicatesRemoved).toBe(0);
  });

  it("handles sentence punctuation and empty text", () => {
    expect(extractEmails("write to me at a@b.com. Thanks!").emails).toEqual([
      "a@b.com",
    ]);
    expect(extractEmails("").emails).toEqual([]);
    expect(extractEmails("no emails here").totalFound).toBe(0);
  });
});

describe("dedupeLines", () => {
  it("removes duplicates keeping order, trims and drops empties by default", () => {
    const r = dedupeLines("a@x.com\n b@y.com \na@x.com\n\nb@y.com");
    expect(r.lines).toEqual(["a@x.com", "b@y.com"]);
    expect(r.duplicatesRemoved).toBe(2);
    expect(r.emptyRemoved).toBe(1);
    expect(r.uniqueLines).toBe(2);
  });

  it("is case-sensitive unless told otherwise", () => {
    expect(dedupeLines("A@x.com\na@x.com").lines).toHaveLength(2);
    const r = dedupeLines("A@x.com\na@x.com", { caseInsensitive: true });
    expect(r.lines).toEqual(["A@x.com"]);
    expect(r.duplicatesRemoved).toBe(1);
  });

  it("respects trim off and removeEmpty off", () => {
    const r = dedupeLines(" a \na", { trim: false });
    expect(r.lines).toEqual([" a ", "a"]);
    const withEmpty = dedupeLines("a\n\nb", { removeEmpty: false });
    expect(withEmpty.lines).toEqual(["a", "", "b"]);
    expect(withEmpty.emptyRemoved).toBe(0);
  });

  it("handles empty input", () => {
    expect(dedupeLines("")).toMatchObject({ lines: [], totalLines: 0 });
  });
});

describe("normalizeDomainInput / isValidDomain", () => {
  it("accepts domains, emails and URLs", () => {
    expect(normalizeDomainInput("Gmail.COM")).toBe("gmail.com");
    expect(normalizeDomainInput("user@Shop.com.bd")).toBe("shop.com.bd");
    expect(normalizeDomainInput("https://www.example.com/path?q=1")).toBe(
      "www.example.com",
    );
    expect(normalizeDomainInput("example.com:8080/x")).toBe("example.com");
    expect(normalizeDomainInput("example.com.")).toBe("example.com");
  });

  it("rejects invalid input", () => {
    for (const bad of ["", "nodot", "a b.com", "-bad.com", "bad..com", "x@y", "exa mple.com"]) {
      expect(normalizeDomainInput(bad), bad).toBeNull();
    }
    expect(isValidDomain("a.b.co")).toBe(true);
    expect(isValidDomain("a.c")).toBe(false);
  });

  it("parseBulkDomains dedupes, collects invalid and truncates", () => {
    const r = parseBulkDomains("gmail.com\nuser@gmail.com\nbad\nyahoo.com", 1);
    expect(r.domains).toEqual(["gmail.com"]);
    expect(r.invalid).toEqual(["bad"]);
    expect(r.duplicates).toBe(1);
    expect(r.truncated).toBe(true);
  });
});

describe("checkDisposable", () => {
  it("flags known disposable domains from emails and bare domains", () => {
    const r = checkDisposable(
      "rahim@gmail.com\ntest@mailinator.com\nyopmail.com\ninfo@shop.com.bd",
    );
    expect(r.disposable.map((e) => e.input)).toEqual([
      "test@mailinator.com",
      "yopmail.com",
    ]);
    expect(r.clean.map((e) => e.input)).toEqual([
      "rahim@gmail.com",
      "info@shop.com.bd",
    ]);
    expect(r.invalid).toEqual([]);
  });

  it("marks invalid input and removes duplicates", () => {
    const r = checkDisposable("not-an-email\na@x.com\nA@X.com");
    expect(r.invalid.map((e) => e.input)).toEqual(["not-an-email"]);
    expect(r.entries).toHaveLength(2);
    expect(r.duplicatesRemoved).toBe(1);
  });
});
