"use client";

import { useMemo, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import {
  UNIT_CATEGORIES,
  categoryById,
  convertUnit,
  formatNumber,
  type UnitCategory,
} from "@/lib/units";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import { ToolCard, useCopy } from "@/components/tool-shared";

const DEFAULTS: Record<UnitCategory, [string, string]> = {
  length: ["km", "mi"],
  weight: ["kg", "lb"],
  temperature: ["c", "f"],
  area: ["bigha", "acre"],
  volume: ["l", "gal-us"],
  speed: ["kmh", "mph"],
  data: ["gb", "gib"],
};

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Browser-এই হয়",
    title: "Unit Converter",
    intro:
      "দৈর্ঘ্য, ওজন, তাপমাত্রা, ক্ষেত্রফল (বিঘা-কাঠা-শতাংশ সহ), আয়তন, গতি আর ডেটা — সব unit এক জায়গায় সঠিক হিসাবে convert করুন।",
    category: "ধরন",
    from: "থেকে",
    to: "তে",
    swap: "অদল-বদল",
    result: "ফলাফল",
    allUnits: "সব unit-এ মান",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. ধরন বাছুন", body: "দৈর্ঘ্য, ওজন, তাপমাত্রা, ক্ষেত্রফল, আয়তন, গতি বা ডেটা — যেটা লাগবে বাছুন।" },
      { title: "২. মান ও unit দিন", body: "সংখ্যা লিখুন, কোন unit থেকে কোন unit-এ যাবেন তা বাছুন। ⇄ দিয়ে অদল-বদল করা যায়।" },
      { title: "৩. ফলাফল copy করুন", body: "ফলাফল সাথে সাথে আসবে, নিচে সব unit-এর মানও দেখতে পাবেন।" },
    ],
    faqs: [
      { q: "হিসাব কতটা সঠিক?", a: "আন্তর্জাতিক সংজ্ঞা অনুযায়ী সঠিক factor ব্যবহার করা হয় (যেমন 1 inch = 2.54 cm, 1 lb = 0.45359237 kg)।" },
      { q: "বিঘা-কাঠা-শতাংশ আছে কি?", a: "হ্যাঁ। ক্ষেত্রফলে বাংলাদেশি বিঘা (২০ কাঠা), কাঠা আর শতাংশ/ডেসিমেল আছে — একর ও বর্গফুটের সাথে convert করা যায়।" },
      { q: "KB আর KiB-এর পার্থক্য কী?", a: "KB = ১০০০ byte (storage কোম্পানির হিসাব), KiB = ১০২৪ byte (computer-এর হিসাব)। দুটোই দেওয়া আছে।" },
    ],
  },
  en: {
    badge: "Free · No login · Runs in your browser",
    title: "Unit Converter",
    intro:
      "Convert length, weight, temperature, area (including Bangladeshi bigha-katha-decimal), volume, speed and data — with exact factors, all in one place.",
    category: "Category",
    from: "From",
    to: "To",
    swap: "Swap",
    result: "Result",
    allUnits: "Value in every unit",
    howTitle: "How to use",
    how: [
      { title: "1. Pick a category", body: "Length, weight, temperature, area, volume, speed or data." },
      { title: "2. Enter value & units", body: "Type a number and choose the from/to units. Use ⇄ to swap direction." },
      { title: "3. Copy the result", body: "The result updates instantly, with the value in every unit listed below." },
    ],
    faqs: [
      { q: "How accurate is it?", a: "It uses exact international definition factors (e.g. 1 inch = 2.54 cm, 1 lb = 0.45359237 kg)." },
      { q: "Are bigha, katha and decimal included?", a: "Yes. Area includes Bangladeshi bigha (20 katha), katha and decimal/shotangsho, convertible with acre and square feet." },
      { q: "KB vs KiB?", a: "KB = 1000 bytes (storage-vendor math), KiB = 1024 bytes (computer math). Both are included." },
    ],
  },
} as const;

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [category, setCategory] = useState<UnitCategory>("length");
  const [fromId, setFromId] = useState(DEFAULTS.length[0]);
  const [toId, setToId] = useState(DEFAULTS.length[1]);
  const [raw, setRaw] = useState("1");
  const { copiedKey, copy } = useCopy();

  const cat = categoryById(category);
  const value = Number(raw.replace(/,/g, ""));
  const valid = raw.trim() !== "" && Number.isFinite(value);
  const result = valid ? convertUnit(category, value, fromId, toId) : NaN;
  const fromUnit = cat.units.find((u) => u.id === fromId);
  const toUnit = cat.units.find((u) => u.id === toId);

  const allRows = useMemo(
    () =>
      valid
        ? cat.units.map((u) => ({
            unit: u,
            value: convertUnit(category, value, fromId, u.id),
          }))
        : [],
    [cat, category, value, fromId, valid],
  );

  function pickCategory(next: UnitCategory) {
    setCategory(next);
    setFromId(DEFAULTS[next][0]);
    setToId(DEFAULTS[next][1]);
  }

  function swap() {
    setFromId(toId);
    setToId(fromId);
    if (Number.isFinite(result)) setRaw(String(Number(result.toPrecision(10))));
  }

  const selectClass = "xm-input w-full px-3 py-2.5 text-sm";

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="unit-converter — convert">
        <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label={c.category}>
          {UNIT_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={category === item.id}
              onClick={() => pickCategory(item.id)}
              className="rounded-full px-3 py-1.5 text-xs font-bold transition-colors"
              style={
                category === item.id
                  ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
                  : {
                      background: "var(--xm-surface2)",
                      color: "var(--xm-muted)",
                      border: "1px solid var(--xm-border)",
                    }
              }
            >
              {item.name[lang]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <label htmlFor="unit-from" className="mb-1.5 block text-sm font-bold">
              {c.from}
            </label>
            <select
              id="unit-from"
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className={selectClass}
            >
              {cat.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name[lang]} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={swap}
            className="xm-sm-btn mb-0.5 px-3 py-2.5"
            aria-label={c.swap}
            title={c.swap}
          >
            ⇄
          </button>
          <div>
            <label htmlFor="unit-to" className="mb-1.5 block text-sm font-bold">
              {c.to}
            </label>
            <select
              id="unit-to"
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className={selectClass}
            >
              {cat.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name[lang]} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        <label htmlFor="unit-value" className="mb-1.5 mt-4 block text-sm font-bold">
          {fromUnit?.name[lang]} ({fromUnit?.symbol})
        </label>
        <input
          id="unit-value"
          inputMode="decimal"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          className="xm-input xm-mono w-full px-3 py-3 text-lg"
          placeholder="1"
        />

        <div
          className="mt-4 rounded-xl px-4 py-3"
          style={{ background: "var(--xm-soft)", border: "1px solid var(--xm-border)" }}
          role="status"
        >
          <div className="text-xs font-bold" style={{ color: "var(--xm-muted)" }}>
            {c.result}
          </div>
          <div className="xm-mono mt-0.5 break-words text-xl font-bold" style={{ color: "var(--xm-primary)" }}>
            {valid
              ? `${formatNumber(value)} ${fromUnit?.symbol} = ${formatNumber(result)} ${toUnit?.symbol}`
              : "—"}
          </div>
        </div>
        <button
          type="button"
          disabled={!valid}
          onClick={() =>
            void copy(`${formatNumber(value)} ${fromUnit?.symbol} = ${formatNumber(result)} ${toUnit?.symbol}`, "result")
          }
          className="xm-sm-btn mt-3 disabled:opacity-50"
        >
          {copiedKey === "result" ? `✓ ${t.copied}` : `⧉ ${t.copy}`}
        </button>
      </ToolCard>

      <ToolCard title={`unit-converter — ${cat.name.en.toLowerCase()}`}>
        <h3 className="mb-2 text-sm font-bold">{c.allUnits}</h3>
        {valid ? (
          <ul className="divide-y" style={{ borderColor: "var(--xm-border)" }}>
            {allRows.map(({ unit, value: v }) => (
              <li
                key={unit.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
                style={unit.id === toId ? { color: "var(--xm-primary)", fontWeight: 700 } : undefined}
              >
                <span className="min-w-0 truncate">
                  {unit.name[lang]} <span style={{ color: "var(--xm-muted)" }}>({unit.symbol})</span>
                </span>
                <span className="xm-mono flex-none">{formatNumber(v)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm" style={{ color: "var(--xm-muted)" }}>
            —
          </p>
        )}
      </ToolCard>
    </div>
  );
}

export default function UnitConverterTool() {
  return (
    <ToolShell current="/unit-converter" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
