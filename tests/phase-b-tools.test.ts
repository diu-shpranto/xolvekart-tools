import { describe, expect, it } from "vitest";
import {
  charsetFor,
  entropyBits,
  generatePassword,
  strengthLevel,
  type PasswordOptions,
} from "@/lib/password";
import { analyzeText, tokenizeWords } from "@/lib/word-count";
import { convertAllCases, convertCase, splitWords } from "@/lib/case-convert";
import { convertUnit, formatNumber } from "@/lib/units";
import {
  convertCurrency,
  formatMoney,
  parseRatesResponse,
  unitRate,
} from "@/lib/currency";

const ALL: PasswordOptions = {
  length: 16,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
};

describe("password generator", () => {
  it("builds charset from toggles and drops ambiguous chars", () => {
    expect(charsetFor({ ...ALL, upper: false, digits: false, symbols: false })).toBe(
      "abcdefghijklmnopqrstuvwxyz",
    );
    const noAmbiguous = charsetFor({ ...ALL, excludeAmbiguous: true });
    for (const ch of "0Oo1lI") expect(noAmbiguous).not.toContain(ch);
    expect(charsetFor({ ...ALL, lower: false, upper: false, digits: false, symbols: false })).toBe("");
  });

  it("generates requested length using only charset characters", () => {
    const pw = generatePassword({ ...ALL, length: 32, symbols: false });
    expect(pw).toHaveLength(32);
    expect(pw).toMatch(/^[A-Za-z0-9]+$/);
    const digitsOnly = generatePassword({
      length: 12, lower: false, upper: false, digits: true, symbols: false, excludeAmbiguous: true,
    });
    expect(digitsOnly).toMatch(/^[2-9]+$/);
  });

  it("is deterministic with an injected random source (rejection sampling)", () => {
    // Values >= limit must be rejected: for max=26, limit = floor(2^32/26)*26.
    const seq = [0xffffffff, 0, 1, 25];
    let i = 0;
    const pw = generatePassword(
      { length: 3, lower: true, upper: false, digits: false, symbols: false, excludeAmbiguous: false },
      (buf) => { buf[0] = seq[i++]; },
    );
    expect(pw).toBe("abz");
  });

  it("computes entropy and strength levels", () => {
    expect(entropyBits({ ...ALL, length: 16, symbols: false })).toBe(95); // 16*log2(62)
    expect(entropyBits({ ...ALL, lower: false, upper: false, digits: false, symbols: false })).toBe(0);
    expect(strengthLevel(30)).toBe("weak");
    expect(strengthLevel(50)).toBe("fair");
    expect(strengthLevel(80)).toBe("strong");
    expect(strengthLevel(128)).toBe("very-strong");
  });
});

describe("word counter", () => {
  it("counts English words, sentences, paragraphs, lines", () => {
    const stats = analyzeText("Hello world. This is a test!\n\nSecond paragraph here");
    expect(stats.words).toBe(9);
    expect(stats.sentences).toBe(3);
    expect(stats.paragraphs).toBe(2);
    expect(stats.lines).toBe(3);
    expect(stats.charactersNoSpaces).toBeLessThan(stats.characters);
  });

  it("counts Bangla words and danda sentence ends", () => {
    const stats = analyzeText("ঢাকা বাংলাদেশের রাজধানী। এটি একটি ব্যস্ত শহর।");
    expect(stats.words).toBe(7);
    expect(stats.sentences).toBe(2);
    expect(tokenizeWords("আমি বাংলায় গান গাই")).toHaveLength(4);
  });

  it("handles empty text and keyword density without stop words", () => {
    const empty = analyzeText("");
    expect(empty.words).toBe(0);
    expect(empty.sentences).toBe(0);
    expect(empty.topWords).toEqual([]);
    const stats = analyzeText("the cat and the dog and the cat");
    expect(stats.topWords[0]).toEqual({ word: "cat", count: 2, density: 25 });
    expect(stats.topWords.some((w) => w.word === "the")).toBe(false);
  });

  it("estimates reading and speaking time", () => {
    const stats = analyzeText(Array(200).fill("word").join(" "));
    expect(stats.readingMinutes).toBeCloseTo(1);
    expect(stats.speakingMinutes).toBeCloseTo(200 / 130);
  });
});

describe("case converter", () => {
  it("converts all 8 cases", () => {
    const all = convertAllCases("hello world from xolve");
    expect(all.upper).toBe("HELLO WORLD FROM XOLVE");
    expect(all.lower).toBe("hello world from xolve");
    expect(all.title).toBe("Hello World From Xolve");
    expect(all.camel).toBe("helloWorldFromXolve");
    expect(all.pascal).toBe("HelloWorldFromXolve");
    expect(all.snake).toBe("hello_world_from_xolve");
    expect(all.kebab).toBe("hello-world-from-xolve");
  });

  it("sentence case capitalizes after sentence ends", () => {
    expect(convertCase("hello world. this is fine! really?", "sentence")).toBe(
      "Hello world. This is fine! Really?",
    );
  });

  it("splits camelCase and acronym humps for identifier cases", () => {
    expect(splitWords("myHTTPServer_name-x")).toEqual(["my", "HTTP", "Server", "name", "x"]);
    expect(convertCase("myHTTPServer", "snake")).toBe("my_http_server");
    expect(convertCase("already_snake_case", "camel")).toBe("alreadySnakeCase");
    expect(convertCase("", "camel")).toBe("");
  });
});

describe("unit converter", () => {
  it("converts length/weight with exact factors", () => {
    expect(convertUnit("length", 1, "in", "cm")).toBeCloseTo(2.54, 10);
    expect(convertUnit("length", 1, "mi", "km")).toBeCloseTo(1.609344, 10);
    expect(convertUnit("weight", 1, "lb", "kg")).toBeCloseTo(0.45359237, 10);
    expect(convertUnit("weight", 1, "kg", "g")).toBe(1000);
  });

  it("converts temperature through Celsius", () => {
    expect(convertUnit("temperature", 100, "c", "f")).toBe(212);
    expect(convertUnit("temperature", 32, "f", "c")).toBe(0);
    expect(convertUnit("temperature", -40, "c", "f")).toBe(-40);
    expect(convertUnit("temperature", 0, "c", "k")).toBeCloseTo(273.15);
    expect(convertUnit("temperature", 0, "k", "f")).toBeCloseTo(-459.67);
  });

  it("converts Bangladeshi land units", () => {
    expect(convertUnit("area", 1, "bigha", "katha")).toBeCloseTo(20, 6);
    expect(convertUnit("area", 1, "acre", "decimal")).toBeCloseTo(100, 6);
    expect(convertUnit("area", 1, "bigha", "ft2")).toBeCloseTo(14400, 4);
  });

  it("converts volume, speed and data", () => {
    expect(convertUnit("volume", 1, "gal-us", "l")).toBeCloseTo(3.785411784, 9);
    expect(convertUnit("speed", 100, "kmh", "mph")).toBeCloseTo(62.1371, 4);
    expect(convertUnit("data", 1, "gib", "gb")).toBeCloseTo(1.073741824, 9);
    expect(convertUnit("data", 1, "byte", "bit")).toBe(8);
  });

  it("round-trips and rejects bad input", () => {
    const there = convertUnit("length", 42, "km", "mi");
    expect(convertUnit("length", there, "mi", "km")).toBeCloseTo(42, 9);
    expect(convertUnit("length", NaN, "km", "mi")).toBeNaN();
    expect(convertUnit("length", 1, "km", "nope")).toBeNaN();
  });

  it("formats numbers without float noise", () => {
    expect(formatNumber(0.1 + 0.2)).toBe("0.3");
    expect(formatNumber(1234567.891)).toBe("1,234,567.891");
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(NaN)).toBe("—");
  });
});

describe("currency converter", () => {
  const snapshot = parseRatesResponse(
    {
      result: "success",
      base_code: "USD",
      time_last_update_unix: 1797120152,
      rates: { USD: 1, BDT: 124.715399, EUR: 0.926458, BAD: "x", NEG: -5 },
    },
    123456,
  );

  it("parses a real-shaped API response, dropping invalid rates", () => {
    expect(snapshot?.base).toBe("USD");
    expect(snapshot?.rates.BDT).toBeCloseTo(124.715399);
    expect(snapshot?.rates.BAD).toBeUndefined();
    expect(snapshot?.rates.NEG).toBeUndefined();
    expect(snapshot?.updatedUnix).toBe(1797120152);
    expect(snapshot?.fetchedAt).toBe(123456);
  });

  it("rejects error/malformed responses (never fakes rates)", () => {
    expect(parseRatesResponse({ result: "error" }, 0)).toBeNull();
    expect(parseRatesResponse(null, 0)).toBeNull();
    expect(parseRatesResponse({ result: "success", base_code: "USD", rates: {} }, 0)).toBeNull();
  });

  it("converts through the base in both directions", () => {
    expect(convertCurrency(snapshot!, 100, "USD", "BDT")).toBeCloseTo(12471.5399, 3);
    expect(convertCurrency(snapshot!, 12471.5399, "BDT", "USD")).toBeCloseTo(100, 3);
    expect(unitRate(snapshot!, "EUR", "BDT")).toBeCloseTo(124.715399 / 0.926458, 6);
    expect(convertCurrency(snapshot!, 1, "USD", "XXX")).toBeNaN();
  });

  it("formats money with sensible precision", () => {
    expect(formatMoney(12471.5399)).toBe("12,471.54");
    expect(formatMoney(0.008)).toBe("0.008000");
    expect(formatMoney(NaN)).toBe("—");
  });
});
