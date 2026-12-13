import { describe, expect, it } from "vitest";
import { AWAY_RELOAD_MS, awayDecision } from "@/lib/away-reload";

const t0 = 1_700_000_000_000;

describe("awayDecision (5-minute auto-reload rule)", () => {
  it("never reloads without a hidden timestamp", () => {
    expect(awayDecision(null, t0, false)).toBe("none");
    expect(awayDecision(Number.NaN, t0, false)).toBe("none");
  });

  it("never reloads when away 5 minutes or less", () => {
    expect(awayDecision(t0, t0 + 60_000, false)).toBe("none");
    expect(awayDecision(t0, t0 + AWAY_RELOAD_MS - 1, false)).toBe("none");
    expect(awayDecision(t0, t0 + AWAY_RELOAD_MS, false)).toBe("none");
  });

  it("reloads when away more than 5 minutes and idle", () => {
    expect(awayDecision(t0, t0 + AWAY_RELOAD_MS + 1, false)).toBe("reload");
    expect(awayDecision(t0, t0 + 60 * 60_000, false)).toBe("reload");
  });

  it("skips reload while a fetch is running, however long away", () => {
    expect(awayDecision(t0, t0 + AWAY_RELOAD_MS + 1, true)).toBe("skip-busy");
    expect(awayDecision(t0, t0 + 60 * 60_000, true)).toBe("skip-busy");
  });
});
