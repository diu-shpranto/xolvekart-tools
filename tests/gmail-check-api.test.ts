import { afterEach, describe, expect, it, vi } from "vitest";
import { buildResult } from "@/lib/email-check";
import {
  enrichWithGmailCheckApi,
  gmailCheckApiEnabled,
  mapGmailApiStatus,
  parseGmailApiResponse,
} from "@/lib/gmail-check-api";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("mapGmailApiStatus / parseGmailApiResponse", () => {
  it("maps documented statuses; ambiguous bad -> unknown", () => {
    expect(mapGmailApiStatus("live")).toBe("live");
    expect(mapGmailApiStatus("Verify")).toBe("verify");
    expect(mapGmailApiStatus("disabled")).toBe("disabled");
    expect(mapGmailApiStatus("unregistered")).toBe("unregistered");
    expect(mapGmailApiStatus("bad")).toBe("unknown");
    expect(mapGmailApiStatus(undefined)).toBe("unknown");
  });
  it("parses response array, ignores junk", () => {
    const map = parseGmailApiResponse([
      { email: "A@Gmail.com", status: "live", details: "Active" },
      { email: "b@gmail.com", status: "unregistered" },
      { nope: true },
      "junk",
    ]);
    expect(map.get("a@gmail.com")).toBe("live");
    expect(map.get("b@gmail.com")).toBe("unregistered");
    expect(map.size).toBe(2);
    expect(parseGmailApiResponse(null).size).toBe(0);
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

  it("sends only Gmail addresses, Bearer key server-side, applies status", async () => {
    vi.stubEnv("GMAIL_CHECK_API_KEY", "test-key-123");
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toContain("gmail-validation.mbahbabat.workers.dev/check1");
      expect((init.headers as Record<string, string>).Authorization).toBe(
        "Bearer test-key-123",
      );
      expect(JSON.parse(init.body as string)).toEqual({
        mail: ["a@gmail.com", "b@gmail.com"],
      });
      return {
        ok: true,
        json: async () => [
          { email: "a@gmail.com", status: "live" },
          { email: "b@gmail.com", status: "disabled" },
        ],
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
    expect(results[1].accountStatus).toBe("disabled");
    expect(results[2].accountStatus).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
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
