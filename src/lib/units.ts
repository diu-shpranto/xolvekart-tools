/**
 * Unit conversion with exact definition factors (SI / international
 * yard-and-pound agreement). Pure functions, run fully in the browser.
 * Every linear unit stores its factor to the category base unit.
 * Temperature is affine, so it converts through Celsius explicitly.
 */

export type UnitCategory =
  | "length"
  | "weight"
  | "temperature"
  | "area"
  | "volume"
  | "speed"
  | "data";

export interface UnitDef {
  id: string;
  symbol: string;
  name: { bn: string; en: string };
  /** Multiply by this to get the category base unit. Unused for temperature. */
  toBase: number;
}

export const UNIT_CATEGORIES: Array<{
  id: UnitCategory;
  name: { bn: string; en: string };
  units: UnitDef[];
}> = [
  {
    id: "length",
    name: { bn: "দৈর্ঘ্য", en: "Length" },
    units: [
      { id: "mm", symbol: "mm", name: { bn: "মিলিমিটার", en: "Millimeter" }, toBase: 0.001 },
      { id: "cm", symbol: "cm", name: { bn: "সেন্টিমিটার", en: "Centimeter" }, toBase: 0.01 },
      { id: "m", symbol: "m", name: { bn: "মিটার", en: "Meter" }, toBase: 1 },
      { id: "km", symbol: "km", name: { bn: "কিলোমিটার", en: "Kilometer" }, toBase: 1000 },
      { id: "in", symbol: "in", name: { bn: "ইঞ্চি", en: "Inch" }, toBase: 0.0254 },
      { id: "ft", symbol: "ft", name: { bn: "ফুট", en: "Foot" }, toBase: 0.3048 },
      { id: "yd", symbol: "yd", name: { bn: "গজ (ইয়ার্ড)", en: "Yard" }, toBase: 0.9144 },
      { id: "mi", symbol: "mi", name: { bn: "মাইল", en: "Mile" }, toBase: 1609.344 },
      { id: "nmi", symbol: "nmi", name: { bn: "নটিক্যাল মাইল", en: "Nautical mile" }, toBase: 1852 },
    ],
  },
  {
    id: "weight",
    name: { bn: "ওজন", en: "Weight" },
    units: [
      { id: "mg", symbol: "mg", name: { bn: "মিলিগ্রাম", en: "Milligram" }, toBase: 0.000001 },
      { id: "g", symbol: "g", name: { bn: "গ্রাম", en: "Gram" }, toBase: 0.001 },
      { id: "kg", symbol: "kg", name: { bn: "কেজি", en: "Kilogram" }, toBase: 1 },
      { id: "t", symbol: "t", name: { bn: "টন", en: "Metric ton" }, toBase: 1000 },
      { id: "oz", symbol: "oz", name: { bn: "আউন্স", en: "Ounce" }, toBase: 0.028349523125 },
      { id: "lb", symbol: "lb", name: { bn: "পাউন্ড", en: "Pound" }, toBase: 0.45359237 },
      { id: "maund", symbol: "মন", name: { bn: "মন", en: "Maund (BD)" }, toBase: 37.3242 },
    ],
  },
  {
    id: "temperature",
    name: { bn: "তাপমাত্রা", en: "Temperature" },
    units: [
      { id: "c", symbol: "°C", name: { bn: "সেলসিয়াস", en: "Celsius" }, toBase: 1 },
      { id: "f", symbol: "°F", name: { bn: "ফারেনহাইট", en: "Fahrenheit" }, toBase: 1 },
      { id: "k", symbol: "K", name: { bn: "কেলভিন", en: "Kelvin" }, toBase: 1 },
    ],
  },
  {
    id: "area",
    name: { bn: "ক্ষেত্রফল", en: "Area" },
    units: [
      { id: "cm2", symbol: "cm²", name: { bn: "বর্গ সেন্টিমিটার", en: "Square centimeter" }, toBase: 0.0001 },
      { id: "m2", symbol: "m²", name: { bn: "বর্গমিটার", en: "Square meter" }, toBase: 1 },
      { id: "km2", symbol: "km²", name: { bn: "বর্গকিলোমিটার", en: "Square kilometer" }, toBase: 1_000_000 },
      { id: "ft2", symbol: "ft²", name: { bn: "বর্গফুট", en: "Square foot" }, toBase: 0.09290304 },
      { id: "acre", symbol: "acre", name: { bn: "একর", en: "Acre" }, toBase: 4046.8564224 },
      { id: "hectare", symbol: "ha", name: { bn: "হেক্টর", en: "Hectare" }, toBase: 10_000 },
      { id: "bigha", symbol: "বিঘা", name: { bn: "বিঘা (BD)", en: "Bigha (BD)" }, toBase: 1337.803776 },
      { id: "katha", symbol: "কাঠা", name: { bn: "কাঠা (BD)", en: "Katha (BD)" }, toBase: 66.8901888 },
      { id: "decimal", symbol: "শতাংশ", name: { bn: "শতাংশ / ডেসিমেল", en: "Decimal (shotangsho)" }, toBase: 40.468564224 },
    ],
  },
  {
    id: "volume",
    name: { bn: "আয়তন", en: "Volume" },
    units: [
      { id: "ml", symbol: "mL", name: { bn: "মিলিলিটার", en: "Milliliter" }, toBase: 0.001 },
      { id: "l", symbol: "L", name: { bn: "লিটার", en: "Liter" }, toBase: 1 },
      { id: "m3", symbol: "m³", name: { bn: "ঘনমিটার", en: "Cubic meter" }, toBase: 1000 },
      { id: "ft3", symbol: "ft³", name: { bn: "ঘনফুট", en: "Cubic foot" }, toBase: 28.316846592 },
      { id: "gal-us", symbol: "gal", name: { bn: "গ্যালন (US)", en: "Gallon (US)" }, toBase: 3.785411784 },
      { id: "cup", symbol: "cup", name: { bn: "কাপ (US)", en: "Cup (US)" }, toBase: 0.2365882365 },
    ],
  },
  {
    id: "speed",
    name: { bn: "গতি", en: "Speed" },
    units: [
      { id: "ms", symbol: "m/s", name: { bn: "মিটার/সেকেন্ড", en: "Meter/second" }, toBase: 1 },
      { id: "kmh", symbol: "km/h", name: { bn: "কিমি/ঘণ্টা", en: "Kilometer/hour" }, toBase: 1000 / 3600 },
      { id: "mph", symbol: "mph", name: { bn: "মাইল/ঘণ্টা", en: "Mile/hour" }, toBase: 0.44704 },
      { id: "knot", symbol: "kn", name: { bn: "নট", en: "Knot" }, toBase: 1852 / 3600 },
      { id: "fts", symbol: "ft/s", name: { bn: "ফুট/সেকেন্ড", en: "Foot/second" }, toBase: 0.3048 },
    ],
  },
  {
    id: "data",
    name: { bn: "ডেটা", en: "Data" },
    units: [
      { id: "bit", symbol: "bit", name: { bn: "বিট", en: "Bit" }, toBase: 0.125 },
      { id: "byte", symbol: "B", name: { bn: "বাইট", en: "Byte" }, toBase: 1 },
      { id: "kb", symbol: "KB", name: { bn: "কিলোবাইট (1000)", en: "Kilobyte (1000)" }, toBase: 1e3 },
      { id: "kib", symbol: "KiB", name: { bn: "কিবিবাইট (1024)", en: "Kibibyte (1024)" }, toBase: 1024 },
      { id: "mb", symbol: "MB", name: { bn: "মেগাবাইট", en: "Megabyte" }, toBase: 1e6 },
      { id: "mib", symbol: "MiB", name: { bn: "মেবিবাইট", en: "Mebibyte" }, toBase: 1024 ** 2 },
      { id: "gb", symbol: "GB", name: { bn: "গিগাবাইট", en: "Gigabyte" }, toBase: 1e9 },
      { id: "gib", symbol: "GiB", name: { bn: "গিবিবাইট", en: "Gibibyte" }, toBase: 1024 ** 3 },
      { id: "tb", symbol: "TB", name: { bn: "টেরাবাইট", en: "Terabyte" }, toBase: 1e12 },
      { id: "tib", symbol: "TiB", name: { bn: "টেবিবাইট", en: "Tebibyte" }, toBase: 1024 ** 4 },
    ],
  },
];

export function categoryById(id: UnitCategory) {
  return UNIT_CATEGORIES.find((c) => c.id === id) ?? UNIT_CATEGORIES[0];
}

function toCelsius(value: number, from: string): number {
  if (from === "f") return ((value - 32) * 5) / 9;
  if (from === "k") return value - 273.15;
  return value;
}

function fromCelsius(celsius: number, to: string): number {
  if (to === "f") return (celsius * 9) / 5 + 32;
  if (to === "k") return celsius + 273.15;
  return celsius;
}

export function convertUnit(
  category: UnitCategory,
  value: number,
  fromId: string,
  toId: string,
): number {
  if (!Number.isFinite(value)) return NaN;
  if (category === "temperature") {
    return fromCelsius(toCelsius(value, fromId), toId);
  }
  const units = categoryById(category).units;
  const from = units.find((u) => u.id === fromId);
  const to = units.find((u) => u.id === toId);
  if (!from || !to) return NaN;
  return (value * from.toBase) / to.toBase;
}

/** Human-friendly number: trims float noise, keeps up to 10 significant digits. */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e15 || abs < 1e-9) return value.toExponential(6).replace(/\.?0+e/, "e");
  const rounded = Number(value.toPrecision(10));
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 10 });
}
