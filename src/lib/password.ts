/**
 * Secure password generation, fully client-side.
 * Uses crypto.getRandomValues with rejection sampling (no modulo bias).
 * Generated passwords are never sent to a server or stored anywhere.
 */

export interface PasswordOptions {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  /** Drop look-alike characters: 0 O o 1 l I | ` ' " */
  excludeAmbiguous: boolean;
}

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 16,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
};

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
} as const;

const AMBIGUOUS = new Set("0Oo1lI|`'\"".split(""));

export function charsetFor(options: PasswordOptions): string {
  let charset = "";
  if (options.lower) charset += SETS.lower;
  if (options.upper) charset += SETS.upper;
  if (options.digits) charset += SETS.digits;
  if (options.symbols) charset += SETS.symbols;
  if (options.excludeAmbiguous) {
    charset = charset.split("").filter((c) => !AMBIGUOUS.has(c)).join("");
  }
  return charset;
}

/** Entropy in bits for a uniformly random password from this charset. */
export function entropyBits(options: PasswordOptions): number {
  const size = charsetFor(options).length;
  if (size < 2) return 0;
  return Math.round(options.length * Math.log2(size));
}

export type StrengthLevel = "weak" | "fair" | "strong" | "very-strong";

export function strengthLevel(bits: number): StrengthLevel {
  if (bits < 40) return "weak";
  if (bits < 64) return "fair";
  if (bits < 100) return "strong";
  return "very-strong";
}

/** Uniform random index in [0, max) via rejection sampling. */
function randomIndex(max: number, random: (buf: Uint32Array) => void): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    random(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

export function generatePassword(
  options: PasswordOptions,
  random: (buf: Uint32Array) => void = (buf) => crypto.getRandomValues(buf),
): string {
  const charset = charsetFor(options);
  if (charset.length === 0) return "";
  const length = Math.max(1, Math.min(256, Math.floor(options.length)));
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += charset[randomIndex(charset.length, random)];
  }
  return out;
}

export function generatePasswords(options: PasswordOptions, count = 5): string[] {
  return Array.from({ length: count }, () => generatePassword(options));
}
