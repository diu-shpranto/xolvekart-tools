/**
 * Currency conversion against live rates from open.er-api.com
 * (free, no key, CORS `Access-Control-Allow-Origin: *` — verified
 * 13 Dec 2026, so the browser fetches directly; no server proxy).
 * Rates are cached in sessionStorage with their timestamp. If the
 * fetch fails we show an error — rates are NEVER faked or hardcoded.
 */

export interface RatesSnapshot {
  base: string;
  rates: Record<string, number>;
  /** Unix seconds of the provider's last update. */
  updatedUnix: number;
  /** Unix ms when this browser fetched the snapshot. */
  fetchedAt: number;
}

export const RATES_API = "https://open.er-api.com/v6/latest/USD";
export const RATES_CACHE_KEY = "codebyxolve_rates_v1";
/** Re-fetch after 1 hour in the same session (provider updates daily). */
export const RATES_TTL_MS = 60 * 60 * 1000;

export interface CurrencyDef {
  code: string;
  name: { bn: string; en: string };
}

/** Popular first (BDT audience), then the rest of the majors. */
export const CURRENCIES: CurrencyDef[] = [
  { code: "BDT", name: { bn: "বাংলাদেশি টাকা", en: "Bangladeshi Taka" } },
  { code: "USD", name: { bn: "মার্কিন ডলার", en: "US Dollar" } },
  { code: "EUR", name: { bn: "ইউরো", en: "Euro" } },
  { code: "GBP", name: { bn: "ব্রিটিশ পাউন্ড", en: "British Pound" } },
  { code: "INR", name: { bn: "ভারতীয় রুপি", en: "Indian Rupee" } },
  { code: "SAR", name: { bn: "সৌদি রিয়াল", en: "Saudi Riyal" } },
  { code: "AED", name: { bn: "UAE দিরহাম", en: "UAE Dirham" } },
  { code: "QAR", name: { bn: "কাতারি রিয়াল", en: "Qatari Riyal" } },
  { code: "KWD", name: { bn: "কুয়েতি দিনার", en: "Kuwaiti Dinar" } },
  { code: "MYR", name: { bn: "মালয়েশিয়ান রিংগিত", en: "Malaysian Ringgit" } },
  { code: "SGD", name: { bn: "সিঙ্গাপুর ডলার", en: "Singapore Dollar" } },
  { code: "PKR", name: { bn: "পাকিস্তানি রুপি", en: "Pakistani Rupee" } },
  { code: "NPR", name: { bn: "নেপালি রুপি", en: "Nepalese Rupee" } },
  { code: "LKR", name: { bn: "শ্রীলঙ্কান রুপি", en: "Sri Lankan Rupee" } },
  { code: "CNY", name: { bn: "চীনা ইউয়ান", en: "Chinese Yuan" } },
  { code: "JPY", name: { bn: "জাপানি ইয়েন", en: "Japanese Yen" } },
  { code: "AUD", name: { bn: "অস্ট্রেলিয়ান ডলার", en: "Australian Dollar" } },
  { code: "CAD", name: { bn: "কানাডিয়ান ডলার", en: "Canadian Dollar" } },
  { code: "CHF", name: { bn: "সুইস ফ্রাঁ", en: "Swiss Franc" } },
  { code: "KRW", name: { bn: "দক্ষিণ কোরীয় ওন", en: "South Korean Won" } },
  { code: "THB", name: { bn: "থাই বাত", en: "Thai Baht" } },
  { code: "IDR", name: { bn: "ইন্দোনেশিয়ান রুপিয়াহ", en: "Indonesian Rupiah" } },
  { code: "TRY", name: { bn: "তুর্কি লিরা", en: "Turkish Lira" } },
  { code: "RUB", name: { bn: "রাশিয়ান রুবল", en: "Russian Ruble" } },
  { code: "ZAR", name: { bn: "দক্ষিণ আফ্রিকান র্যান্ড", en: "South African Rand" } },
];

export function parseRatesResponse(json: unknown, fetchedAt: number): RatesSnapshot | null {
  if (typeof json !== "object" || json === null) return null;
  const obj = json as Record<string, unknown>;
  if (obj.result !== "success") return null;
  if (typeof obj.base_code !== "string") return null;
  if (typeof obj.rates !== "object" || obj.rates === null) return null;
  const rates: Record<string, number> = {};
  for (const [code, value] of Object.entries(obj.rates as Record<string, unknown>)) {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      rates[code] = value;
    }
  }
  if (Object.keys(rates).length === 0) return null;
  return {
    base: obj.base_code,
    rates,
    updatedUnix:
      typeof obj.time_last_update_unix === "number" ? obj.time_last_update_unix : 0,
    fetchedAt,
  };
}

/** Convert via the snapshot base. Returns NaN for unknown codes. */
export function convertCurrency(
  snapshot: RatesSnapshot,
  amount: number,
  from: string,
  to: string,
): number {
  const fromRate = from === snapshot.base ? 1 : snapshot.rates[from];
  const toRate = to === snapshot.base ? 1 : snapshot.rates[to];
  if (!fromRate || !toRate || !Number.isFinite(amount)) return NaN;
  return (amount / fromRate) * toRate;
}

/** Unit rate: 1 `from` = ? `to`. */
export function unitRate(snapshot: RatesSnapshot, from: string, to: string): number {
  return convertCurrency(snapshot, 1, from, to);
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const digits = abs !== 0 && abs < 0.01 ? 6 : abs < 1 ? 4 : 2;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function readCachedRates(now: number): RatesSnapshot | null {
  try {
    const raw = sessionStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RatesSnapshot;
    if (!parsed.rates || now - parsed.fetchedAt > RATES_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchRates(now = Date.now()): Promise<RatesSnapshot> {
  const cached = readCachedRates(now);
  if (cached) return cached;
  const res = await fetch(RATES_API, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`rates_http_${res.status}`);
  const snapshot = parseRatesResponse(await res.json(), now);
  if (!snapshot) throw new Error("rates_bad_response");
  try {
    sessionStorage.setItem(RATES_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    /* cache is best-effort */
  }
  return snapshot;
}
