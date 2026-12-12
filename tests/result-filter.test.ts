import { describe, expect, it } from "vitest";
import {
  entryMatchesEmailQuery,
  filterResultEntries,
} from "@/lib/result-filter";
import { sortResultEntries } from "@/lib/result-sort";

const entry = (email: string, status = "success") => ({
  account: { email },
  status,
});

const entries = [
  entry("rahim.uddin@hotmail.com"),
  entry("karim99@outlook.com", "no_code"),
  entry("Rahima.Begum@live.com", "token_expired"),
  entry("shop.account@hotmail.com"),
];

describe("filterResultEntries", () => {
  it("returns all entries for an empty query", () => {
    expect(filterResultEntries(entries, "")).toHaveLength(4);
    expect(filterResultEntries(entries, "   ")).toHaveLength(4);
  });

  it("matches a partial email substring", () => {
    const out = filterResultEntries(entries, "karim99");
    expect(out.map((e) => e.account.email)).toEqual(["karim99@outlook.com"]);
  });

  it("is case-insensitive on both sides", () => {
    const out = filterResultEntries(entries, "RAHIM");
    expect(out.map((e) => e.account.email)).toEqual([
      "rahim.uddin@hotmail.com",
      "Rahima.Begum@live.com",
    ]);
  });

  it("matches by domain part", () => {
    const out = filterResultEntries(entries, "@hotmail.com");
    expect(out).toHaveLength(2);
  });

  it("trims surrounding whitespace in the query", () => {
    expect(filterResultEntries(entries, "  shop.account  ")).toHaveLength(1);
  });

  it("returns empty when nothing matches", () => {
    expect(filterResultEntries(entries, "nobody@nowhere.example")).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const copy = [...entries];
    filterResultEntries(entries, "rahim");
    expect(entries).toEqual(copy);
  });

  it("keeps success-first order inside the filtered view", () => {
    const sorted = sortResultEntries(entries);
    const out = filterResultEntries(sorted, "rahim");
    // success (rahim.uddin) before error (Rahima.Begum)
    expect(out.map((e) => e.status)).toEqual(["success", "token_expired"]);
  });
});

describe("entryMatchesEmailQuery", () => {
  it("matches exact full address", () => {
    expect(
      entryMatchesEmailQuery(entry("a@b.com"), "a@b.com"),
    ).toBe(true);
  });

  it("empty query matches everything", () => {
    expect(entryMatchesEmailQuery(entry("a@b.com"), "")).toBe(true);
  });
});
