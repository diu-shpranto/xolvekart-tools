import { describe, expect, it, vi, afterEach } from "vitest";
import { enrichWithSonjj, mapSonjjStatus, sonjjEnabled } from "@/lib/sonjj";
import { buildResult } from "@/lib/email-check";

describe("mapSonjjStatus", () => {
  it("maps provider shapes to account status", () => {
    expect(mapSonjjStatus({ status: "live" })).toBe("live");
    expect(mapSonjjStatus({ status: "valid" })).toBe("live");
    expect(mapSonjjStatus({ result: "verify" })).toBe("verify");
    expect(mapSonjjStatus({ data: { status: "disabled" } })).toBe("disabled");
    expect(mapSonjjStatus({ status: "die" })).toBe("disabled");
    expect(mapSonjjStatus({ live: true })).toBe("live");
    expect(mapSonjjStatus({ live: false })).toBe("disabled");
    expect(mapSonjjStatus(null)).toBe("unknown");
    expect(mapSonjjStatus({ status: "something-else" })).toBe("unknown");
  });
});

describe("enrichWithSonjj", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.SONJJ_API_KEY;
  });

  it("is a no-op without the env key", async () => {
    delete process.env.SONJJ_API_KEY;
    expect(sonjjEnabled()).toBe(false);
    const results = [buildResult("a@gmail.com", ["mx"])];
    expect(await enrichWithSonjj(results)).toBe(false);
    expect(results[0].accountStatus).toBeUndefined();
  });

  it("enriches only gmail/microsoft with mocked provider", async () => {
    process.env.SONJJ_API_KEY = "test-key-not-real";
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ status: "live" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    const results = [
      buildResult("a@gmail.com", ["mx"]),
      buildResult("b@hotmail.com", ["mx"]),
      buildResult("c@company.com", ["mx"]),
    ];
    expect(await enrichWithSonjj(results)).toBe(true);
    expect(results[0].accountStatus).toBe("live");
    expect(results[1].accountStatus).toBe("live");
    expect(results[2].accountStatus).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // key goes in header only, never in body
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)["X-Api-Key"]).toBe("test-key-not-real");
    expect(String(init.body)).not.toContain("test-key-not-real");
  });
});
