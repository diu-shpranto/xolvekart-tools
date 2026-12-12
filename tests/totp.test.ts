import { describe, expect, it } from "vitest";
import {
  counterForTime,
  decodeBase32,
  formatCode,
  hotp,
  normalizeBase32Secret,
  parseAlgorithm,
  parseOtpAuthUri,
  parseSecretInput,
  periodProgress,
  secondsRemaining,
  totp,
} from "@/lib/totp";

const ascii = (s: string) => new TextEncoder().encode(s);
// Base32 of the RFC test secret "12345678901234567890".
const RFC_SECRET_B32 = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("decodeBase32", () => {
  it("decodes the RFC secret", () => {
    expect(decodeBase32(RFC_SECRET_B32)).toEqual(ascii("12345678901234567890"));
  });

  it("tolerates lowercase, spaces, hyphens and padding", () => {
    const grouped = "gezd gnbv-gy3t qojq gezdgnbvgy3tqojq";
    expect(decodeBase32(grouped)).toEqual(ascii("12345678901234567890"));
    expect(decodeBase32("MY======")).toEqual(ascii("f"));
    expect(decodeBase32("MZXW6===")).toEqual(ascii("foo"));
    expect(decodeBase32("JBSWY3DPEHPK3PXP")).toHaveLength(10);
  });

  it("rejects invalid characters and impossible lengths", () => {
    expect(() => decodeBase32("")).toThrow("empty_secret");
    expect(() => decodeBase32("JBSWY3DP!")).toThrow("invalid_secret_character");
    expect(() => decodeBase32("ABC0189")).toThrow("invalid_secret_character"); // 0,1,8,9 not in alphabet
    expect(() => decodeBase32("A")).toThrow("invalid_secret_length");
    expect(() => decodeBase32("ABC")).toThrow("invalid_secret_length");
  });

  it("normalizes for storage in memory", () => {
    expect(normalizeBase32Secret("jbsw y3dp-ehpk3pxp")).toBe("JBSWY3DPEHPK3PXP");
  });
});

describe("hotp (RFC 4226 Appendix D)", () => {
  const secret = ascii("12345678901234567890");
  const expected = [
    "755224", "287082", "359152", "969429", "338314",
    "254676", "287922", "162583", "399871", "520489",
  ];

  it("matches all ten test vectors", async () => {
    for (let counter = 0; counter < expected.length; counter++) {
      await expect(hotp(secret, counter)).resolves.toBe(expected[counter]);
    }
  });

  it("supports 8-digit codes and bigint counters", async () => {
    await expect(hotp(secret, 0n, { digits: 8 })).resolves.toBe("84755224");
    await expect(hotp(secret, 1, { digits: 8 })).resolves.toBe("94287082");
  });

  it("rejects bad digits / counters", async () => {
    await expect(hotp(secret, 0, { digits: 5 })).rejects.toThrow("invalid_digits");
    await expect(hotp(secret, -1)).rejects.toThrow("invalid_counter");
  });
});

describe("totp (RFC 6238 Appendix B)", () => {
  // [time seconds, SHA-1, SHA-256, SHA-512] — 8-digit codes, 30s period.
  const vectors: Array<[number, string, string, string]> = [
    [59, "94287082", "46119246", "90693936"],
    [1111111109, "07081804", "68084774", "25091201"],
    [1111111111, "14050471", "67062674", "99943326"],
    [1234567890, "89005924", "91819424", "93441116"],
    [2000000000, "69279037", "90698825", "38618901"],
    [20000000000, "65353130", "77737706", "47863826"],
  ];
  // RFC 6238 secrets differ per hash (20 / 32 / 64 ASCII bytes), base32-encoded:
  const secrets = {
    "SHA-1": RFC_SECRET_B32,
    "SHA-256": "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA====",
    "SHA-512":
      "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA=",
  } as const;

  it("matches SHA-1 / SHA-256 / SHA-512 vectors", async () => {
    for (const [seconds, sha1, sha256, sha512] of vectors) {
      const timeMs = seconds * 1000;
      await expect(
        totp(secrets["SHA-1"], { digits: 8, algorithm: "SHA-1", timeMs }),
      ).resolves.toBe(sha1);
      await expect(
        totp(secrets["SHA-256"], { digits: 8, algorithm: "SHA-256", timeMs }),
      ).resolves.toBe(sha256);
      await expect(
        totp(secrets["SHA-512"], { digits: 8, algorithm: "SHA-512", timeMs }),
      ).resolves.toBe(sha512);
    }
  });

  it("defaults to 6 digits / 30s / SHA-1 and stays stable inside a period", async () => {
    const at59 = await totp(RFC_SECRET_B32, { timeMs: 59_000 });
    expect(at59).toBe("287082"); // counter 1, RFC 4226
    await expect(totp(RFC_SECRET_B32, { timeMs: 30_000 })).resolves.toBe(at59);
    await expect(totp(RFC_SECRET_B32, { timeMs: 60_000 })).resolves.toBe("359152");
  });

  it("honours a custom period", async () => {
    // 60s period at t=119s is still counter 1.
    await expect(totp(RFC_SECRET_B32, { period: 60, timeMs: 119_000 })).resolves.toBe("287082");
  });
});

describe("time helpers", () => {
  it("counter / remaining / progress", () => {
    expect(counterForTime(59_999)).toBe(1);
    expect(secondsRemaining(59_000)).toBe(1);
    expect(secondsRemaining(60_000)).toBe(30);
    expect(secondsRemaining(0)).toBe(30);
    expect(periodProgress(45_000)).toBeCloseTo(0.5);
    expect(periodProgress(60_000)).toBe(0);
  });
});

describe("parseOtpAuthUri", () => {
  it("parses a full totp URI", () => {
    const parsed = parseOtpAuthUri(
      "otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example&digits=8&period=60&algorithm=SHA256",
    );
    expect(parsed).toMatchObject({
      type: "totp",
      issuer: "Example",
      account: "alice@example.com",
      secret: "JBSWY3DPEHPK3PXP",
      digits: 8,
      period: 60,
      algorithm: "SHA-256",
    });
  });

  it("applies defaults and derives issuer from the label", () => {
    const parsed = parseOtpAuthUri(
      "otpauth://totp/GitHub%3Abob?secret=jbswy3dpehpk3pxp",
    );
    expect(parsed).toMatchObject({
      issuer: "GitHub",
      account: "bob",
      secret: "JBSWY3DPEHPK3PXP",
      digits: 6,
      period: 30,
      algorithm: "SHA-1",
    });
  });

  it("parses hotp counter", () => {
    const parsed = parseOtpAuthUri(
      "otpauth://hotp/Example:carol?secret=JBSWY3DPEHPK3PXP&counter=42",
    );
    expect(parsed.type).toBe("hotp");
    expect(parsed.counter).toBe(42);
  });

  it("rejects missing secret, bad algorithm, bad digits, wrong scheme", () => {
    expect(() => parseOtpAuthUri("otpauth://totp/X?issuer=X")).toThrow("missing_secret");
    expect(() =>
      parseOtpAuthUri("otpauth://totp/X?secret=JBSWY3DPEHPK3PXP&algorithm=MD5"),
    ).toThrow("unsupported_algorithm");
    expect(() =>
      parseOtpAuthUri("otpauth://totp/X?secret=JBSWY3DPEHPK3PXP&digits=4"),
    ).toThrow("invalid_digits");
    expect(() => parseOtpAuthUri("https://example.com/?secret=JBSWY3DPEHPK3PXP")).toThrow(
      "invalid_otpauth_uri",
    );
    expect(() => parseOtpAuthUri("otpauth://steam/X?secret=JBSWY3DPEHPK3PXP")).toThrow(
      "unsupported_otp_type",
    );
  });
});

describe("parseSecretInput", () => {
  it("accepts a raw base32 secret with a fallback label", () => {
    const parsed = parseSecretInput("jbsw y3dp ehpk 3pxp", "My Gmail");
    expect(parsed).toMatchObject({
      type: "totp",
      account: "My Gmail",
      secret: "JBSWY3DPEHPK3PXP",
      digits: 6,
      period: 30,
      algorithm: "SHA-1",
    });
  });

  it("routes otpauth URIs to the URI parser", () => {
    const parsed = parseSecretInput(
      "otpauth://totp/Example:alice?secret=JBSWY3DPEHPK3PXP&issuer=Example",
      "ignored",
    );
    expect(parsed.issuer).toBe("Example");
    expect(parsed.account).toBe("alice");
  });

  it("rejects empty / garbage input without echoing it", () => {
    expect(() => parseSecretInput("   ")).toThrow("empty_input");
    expect(() => parseSecretInput("not a secret!!")).toThrow();
  });
});

describe("parseAlgorithm / formatCode", () => {
  it("maps issuer spellings", () => {
    expect(parseAlgorithm(null)).toBe("SHA-1");
    expect(parseAlgorithm("SHA1")).toBe("SHA-1");
    expect(parseAlgorithm("sha-256")).toBe("SHA-256");
    expect(parseAlgorithm("SHA512")).toBe("SHA-512");
    expect(() => parseAlgorithm("MD5")).toThrow("unsupported_algorithm");
  });

  it("groups codes for reading", () => {
    expect(formatCode("123456")).toBe("123 456");
    expect(formatCode("12345678")).toBe("1234 5678");
  });
});
