/**
 * TOTP (RFC 6238) / HOTP (RFC 4226) — pure, client-side only.
 *
 * The secret never leaves the caller: HMAC is computed with WebCrypto
 * (`globalThis.crypto.subtle`, available in browsers and Node 20+), and this
 * module performs no I/O, no logging and no storage. It is safe to unit test
 * in Node and to run entirely in the browser tab.
 */

export type TotpAlgorithm = "SHA-1" | "SHA-256" | "SHA-512";

export interface TotpOptions {
  /** Code length. Authenticator apps use 6 (default) or 8. */
  digits?: number;
  /** Time step in seconds. Default 30. */
  period?: number;
  /** HMAC hash. Default "SHA-1" (what virtually every issuer uses). */
  algorithm?: TotpAlgorithm;
}

export interface ParsedOtpAuth {
  type: "totp" | "hotp";
  /** Display label from the URI path (usually "Issuer:account"). */
  label: string;
  issuer: string;
  account: string;
  /** Base32 secret, normalized (uppercase, no spaces/padding). */
  secret: string;
  digits: number;
  period: number;
  algorithm: TotpAlgorithm;
  /** HOTP only: starting counter from the URI. */
  counter?: number;
}

export const DEFAULT_DIGITS = 6;
export const DEFAULT_PERIOD = 30;
export const DEFAULT_ALGORITHM: TotpAlgorithm = "SHA-1";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * Decode a base32 (RFC 4648) secret. Tolerant of the ways issuers print
 * secrets: lowercase, grouped with spaces or hyphens, padding present or
 * omitted. Throws on any other character or an impossible length.
 */
export function decodeBase32(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[\s-]/g, "").replace(/=+$/, "");
  if (cleaned.length === 0) throw new Error("empty_secret");
  for (const ch of cleaned) {
    if (!BASE32_ALPHABET.includes(ch)) throw new Error("invalid_secret_character");
  }
  // Valid unpadded base32 lengths mod 8: 0, 2, 4, 5, 7.
  const rem = cleaned.length % 8;
  if (rem === 1 || rem === 3 || rem === 6) throw new Error("invalid_secret_length");

  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of cleaned) {
    const value = BASE32_ALPHABET.indexOf(ch);
    if (value === -1) throw new Error("invalid_secret_character");
    buffer = (buffer << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

/** Normalize a base32 secret for display/storage in memory (validates it). */
export function normalizeBase32Secret(input: string): string {
  decodeBase32(input); // throws if invalid
  return input.toUpperCase().replace(/[\s-]/g, "").replace(/=+$/, "");
}

function validateDigits(digits: number): number {
  if (!Number.isInteger(digits) || digits < 6 || digits > 8) {
    throw new Error("invalid_digits");
  }
  return digits;
}

function validatePeriod(period: number): number {
  if (!Number.isInteger(period) || period < 1 || period > 3600) {
    throw new Error("invalid_period");
  }
  return period;
}

/** Map an otpauth `algorithm` parameter ("SHA1", "SHA256", …) to WebCrypto naming. */
export function parseAlgorithm(raw: string | null | undefined): TotpAlgorithm {
  if (!raw) return DEFAULT_ALGORITHM;
  const normalized = raw.toUpperCase().replace(/[-_\s]/g, "");
  if (normalized === "SHA1") return "SHA-1";
  if (normalized === "SHA256") return "SHA-256";
  if (normalized === "SHA512") return "SHA-512";
  throw new Error("unsupported_algorithm");
}

/**
 * HOTP (RFC 4226): HMAC over the 8-byte big-endian counter, dynamic
 * truncation, then mod 10^digits, zero-padded.
 */
export async function hotp(
  secret: Uint8Array,
  counter: number | bigint,
  options: { digits?: number; algorithm?: TotpAlgorithm } = {},
): Promise<string> {
  const digits = validateDigits(options.digits ?? DEFAULT_DIGITS);
  const algorithm = options.algorithm ?? DEFAULT_ALGORITHM;
  if (secret.length === 0) throw new Error("empty_secret");

  const counterBig = BigInt(counter);
  if (counterBig < 0n) throw new Error("invalid_counter");
  const message = new Uint8Array(8);
  let remaining = counterBig;
  for (let i = 7; i >= 0; i--) {
    message[i] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }

  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    secret as BufferSource,
    { name: "HMAC", hash: algorithm },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await globalThis.crypto.subtle.sign("HMAC", key, message as BufferSource),
  );

  const offset = signature[signature.length - 1] & 0x0f;
  const binary =
    ((signature[offset] & 0x7f) << 24) |
    ((signature[offset + 1] & 0xff) << 16) |
    ((signature[offset + 2] & 0xff) << 8) |
    (signature[offset + 3] & 0xff);
  return String(binary % 10 ** digits).padStart(digits, "0");
}

/** Time-step counter for a moment in time (RFC 6238 §4.2, T0 = Unix epoch). */
export function counterForTime(timeMs: number, period: number = DEFAULT_PERIOD): number {
  return Math.floor(timeMs / 1000 / validatePeriod(period));
}

/** Seconds left in the current time step (period … 1, never 0). */
export function secondsRemaining(
  timeMs: number,
  period: number = DEFAULT_PERIOD,
): number {
  const step = validatePeriod(period);
  const elapsed = Math.floor(timeMs / 1000) % step;
  return step - elapsed;
}

/** Fraction of the current time step already elapsed, 0 … <1 (for rings/bars). */
export function periodProgress(timeMs: number, period: number = DEFAULT_PERIOD): number {
  const step = validatePeriod(period);
  return ((timeMs / 1000) % step) / step;
}

/**
 * TOTP (RFC 6238) for a base32 secret at a moment in time.
 * `timeMs` defaults to now; tests pass fixed vectors.
 */
export async function totp(
  secretBase32: string,
  options: TotpOptions & { timeMs?: number } = {},
): Promise<string> {
  const period = validatePeriod(options.period ?? DEFAULT_PERIOD);
  const counter = counterForTime(options.timeMs ?? Date.now(), period);
  return hotp(decodeBase32(secretBase32), counter, {
    digits: options.digits,
    algorithm: options.algorithm,
  });
}

/**
 * Parse an `otpauth://totp/Issuer:account?secret=…&issuer=…&digits=…&period=…&algorithm=…`
 * URI (the format behind authenticator QR codes). Throws Error with a stable
 * machine-readable message on anything unsupported — never echoes the secret.
 */
export function parseOtpAuthUri(uri: string): ParsedOtpAuth {
  let url: URL;
  try {
    url = new URL(uri.trim());
  } catch {
    throw new Error("invalid_otpauth_uri");
  }
  if (url.protocol !== "otpauth:") throw new Error("invalid_otpauth_uri");

  const type = url.hostname.toLowerCase();
  if (type !== "totp" && type !== "hotp") throw new Error("unsupported_otp_type");

  const secretParam = url.searchParams.get("secret");
  if (!secretParam) throw new Error("missing_secret");
  const secret = normalizeBase32Secret(secretParam);

  const label = decodeURIComponent(url.pathname.replace(/^\//, "")).trim();
  const issuerParam = url.searchParams.get("issuer")?.trim() ?? "";
  // Label is usually "Issuer:account"; the issuer param wins when present.
  const colon = label.indexOf(":");
  const labelIssuer = colon > 0 ? label.slice(0, colon).trim() : "";
  const account = (colon >= 0 ? label.slice(colon + 1) : label).trim();
  const issuer = issuerParam || labelIssuer;

  const digitsParam = url.searchParams.get("digits");
  const digits = validateDigits(digitsParam ? Number(digitsParam) : DEFAULT_DIGITS);
  const periodParam = url.searchParams.get("period");
  const period = validatePeriod(periodParam ? Number(periodParam) : DEFAULT_PERIOD);
  const algorithm = parseAlgorithm(url.searchParams.get("algorithm"));

  let counter: number | undefined;
  if (type === "hotp") {
    const counterParam = url.searchParams.get("counter");
    counter = counterParam ? Number(counterParam) : 0;
    if (!Number.isInteger(counter) || counter < 0) throw new Error("invalid_counter");
  }

  return { type, label, issuer, account, secret, digits, period, algorithm, counter };
}

/**
 * Accept either a raw base32 secret or a full otpauth:// URI and return a
 * uniform account config. `fallbackLabel` names a raw secret when the user
 * typed one; otpauth labels/issuers take precedence.
 */
export function parseSecretInput(input: string, fallbackLabel = ""): ParsedOtpAuth {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("empty_input");
  if (/^otpauth:\/\//i.test(trimmed)) return parseOtpAuthUri(trimmed);
  const secret = normalizeBase32Secret(trimmed);
  return {
    type: "totp",
    label: fallbackLabel.trim(),
    issuer: "",
    account: fallbackLabel.trim(),
    secret,
    digits: DEFAULT_DIGITS,
    period: DEFAULT_PERIOD,
    algorithm: DEFAULT_ALGORITHM,
  };
}

/** Group a code for reading aloud: 6 → "123 456", 8 → "1234 5678". */
export function formatCode(code: string): string {
  if (code.length === 6) return `${code.slice(0, 3)} ${code.slice(3)}`;
  if (code.length === 8) return `${code.slice(0, 4)} ${code.slice(4)}`;
  return code;
}
