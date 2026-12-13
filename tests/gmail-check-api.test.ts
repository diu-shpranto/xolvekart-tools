import { afterEach, describe, expect, it, vi } from "vitest";
import { buildResult } from "@/lib/email-check";
import {
  enrichWithGmailCheckApi,
  gmailCheckApiEnabled,
  gmailCheckApiUrl,
  mapGmailApiStatus,
  parseGmailApiResponse,
} from "@/lib/gmail-check-api";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("mapGmailApiStatus / parseGmailApiResponse", () => {
  it("maps netnit deepcheck statuses (ver -> verify)", () => {
    expect(mapGmailApiStatus("live")).toBe("live");
    expect(mapGmailApiStatus("ver")).toBe("verify");
    expect(mapGmailApiStatus("Verify")).toBe("verify"); // legacy spelling
    expect(mapGmailApiStatus("disabled")).toBe("disabled");
    expect(mapGmailApiStatus("unregistered")).toBe("unregistered");
    expect(mapGmailApiStatus("failed")).toBe("unknown");
    expect(mapGmailApiStatus("bad")).toBe("unknown");
    expect(mapGmailApiStatus(undefined)).toBe("unknown");
  });
  it("parses netnit {results:[...]} reply, ignores junk", () => {
    const map = parseGmailApiResponse({
      results: [
        { email: "A@Gmail.com", status: "live", details: "Deep Check" },
        { email: "b@gmail.com", status: "ver" },
        { email: "c@gmail.com", status: "disabled" },
        { nope: true },
        "junk",
      ],
      subscription_credits_remaining: 999,
      api_credits_remaining: 1000,
    });
    expect(map.get("a@gmail.com")).toBe("live");
    expect(map.get("b@gmail.com")).toBe("verify");
    expect(map.get("c@gmail.com")).toBe("disabled");
    expect(map.size).toBe(3);
    expect(parseGmailApiResponse(null).size).toBe(0);
  });
  it("still parses legacy bare-array reply", () => {
    const map = parseGmailApiResponse([
      { email: "a@gmail.com", status: "live" },
    ]);
    expect(map.get("a@gmail.com")).toBe("live");
  });
  it("endpoint defaults to netnit deepcheck, env overrides win", () => {
    vi.stubEnv("GMAIL_CHECK_API_URL", "");
    vi.stubEnv("GMAIL_CHECK_API_BASE", "");
    expect(gmailCheckApiUrl()).toBe("https://apikey.netnit.net/deepcheck");
    vi.stubEnv("GMAIL_CHECK_API_BASE", "https://example.com/");
    expect(gmailCheckApiUrl()).toBe("https://example.com/deepcheck");
    vi.stubEnv("GMAIL_CHECK_API_URL", "https://example.com/custom");
    expect(gmailCheckApiUrl()).toBe("https://example.com/custom");
  });
});

describe("enrichWithGmailCheckApi", () => {
  it("no-op without env key (Valid fallback)", async () => {
    vi.stubEnv("GMAIL_CHECK_API_KEY", "");
    expect(gmailCheckApiEnabled()).toBe(false);
    const results = [buildResult("a@gmail.com", ["mx"])];
    await expect(enrichWithGmailCheckApi(results)).resolves.toBe(false);
    expect(results[0].accountStatus).toBeUndefined();
  });

  it("POSTs {mail:[...]} to netnit deepcheck with Bearer key, applies status", async () => {
    vi.stubEnv("GMAIL_CHECK_API_KEY", "test-key-123");
    vi.stubEnv("GMAIL_CHECK_API_URL", "");
    vi.stubEnv("GMAIL_CHECK_API_BASE", "");
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe("https://apikey.netnit.net/deepcheck");
      expect((init.headers as Record<string, string>).Authorization).toBe(
        "Bearer test-key-123",
      );
      expect(JSON.parse(init.body as string)).toEqual({
        mail: ["a@gmail.com", "b@gmail.com"],
      });
      return {
        ok: true,
        json: async () => ({
          results: [
            { email: "a@gmail.com", status: "live", details: "Deep Check" },
            { email: "b@gmail.com", status: "ver", details: "Deep Check" },
          ],
          subscription_credits_remaining: 998,
          api_credits_remaining: 998,
        }),
      } as Response;
    });
    vi.stubGlobal("fetch", fetchMock);
    const results = [
      buildResult("a@gmail.com", ["mx"]),
      buildResult("b@gmail.com", ["mx"]),
      buildResult("c@outlook.com", ["mx"]),
      buildResult("bad-format@", null),
    ];
    await expect(enrichWithGmailCheckApi(results)).resolves.toBe(true);
    expect(results[0].accountStatus).toBe("live");
    expect(results[1].accountStatus).toBe("verify");
    expect(results[2].accountStatus).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries provider failed once, then applies status", async () => {
    vi.stubEnv("GMAIL_CHECK_API_KEY", "test-key-123");
    let call = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        call += 1;
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                email: "a@gmail.com",
                status: call === 1 ? "failed" : "live",
              },
            ],
          }),
        } as Response;
      }),
    );
    const results = [buildResult("a@gmail.com", ["mx"])];
    await enrichWithGmailCheckApi(results);
    expect(results[0].accountStatus).toBe("live");
    expect(call).toBe(2);
  });

  it("API failure leaves results untouched (never fake)", async () => {
    vi.stubEnv("GMAIL_CHECK_API_KEY", "test-key-123");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("down");
      }),
    );
    const results = [buildResult("a@gmail.com", ["mx"])];
    await enrichWithGmailCheckApi(results);
    expect(results[0].accountStatus).toBeUndefined();
    expect(results[0].status).toBe("ok");
  });
});
