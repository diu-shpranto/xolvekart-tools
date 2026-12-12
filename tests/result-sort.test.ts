import { describe, expect, it } from "vitest";
import { resultStatusRank, sortResultEntries } from "@/lib/result-sort";

// Fake entries only — no real accounts.
const entry = (id: string, status: string) => ({ id, status });

describe("sortResultEntries", () => {
  it("orders success first, then no_code, then errors/other", () => {
    const input = [
      entry("a", "token_expired"),
      entry("b", "no_code"),
      entry("c", "success"),
      entry("d", "network_error"),
      entry("e", "success"),
      entry("f", "no_code"),
    ];
    expect(sortResultEntries(input).map((e) => e.id)).toEqual([
      "c",
      "e",
      "b",
      "f",
      "a",
      "d",
    ]);
  });

  it("is stable within each group (original order preserved)", () => {
    const input = [
      entry("s1", "success"),
      entry("x1", "graph_error"),
      entry("s2", "success"),
      entry("n1", "no_code"),
      entry("x2", "invalid"),
      entry("n2", "no_code"),
      entry("s3", "success"),
    ];
    expect(sortResultEntries(input).map((e) => e.id)).toEqual([
      "s1",
      "s2",
      "s3",
      "n1",
      "n2",
      "x1",
      "x2",
    ]);
  });

  it("puts queued/running/cancelled and unknown statuses in the last group", () => {
    const input = [
      entry("q", "queued"),
      entry("ok", "success"),
      entry("r", "running"),
      entry("nc", "no_code"),
      entry("cx", "cancelled"),
      entry("u", "something_new"),
    ];
    expect(sortResultEntries(input).map((e) => e.id)).toEqual([
      "ok",
      "nc",
      "q",
      "r",
      "cx",
      "u",
    ]);
  });

  it("does not mutate the input array", () => {
    const input = [entry("a", "no_code"), entry("b", "success")];
    const sorted = sortResultEntries(input);
    expect(input.map((e) => e.id)).toEqual(["a", "b"]);
    expect(sorted).not.toBe(input);
  });

  it("handles empty and single-group lists", () => {
    expect(sortResultEntries([])).toEqual([]);
    const input = [entry("a", "success"), entry("b", "success")];
    expect(sortResultEntries(input).map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("ranks statuses success < no_code < other", () => {
    expect(resultStatusRank("success")).toBeLessThan(resultStatusRank("no_code"));
    expect(resultStatusRank("no_code")).toBeLessThan(resultStatusRank("rate_limited"));
  });
});
