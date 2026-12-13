"use client";

import { useCallback, useEffect, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import {
  CURRENCIES,
  convertCurrency,
  fetchRates,
  formatMoney,
  unitRate,
  type RatesSnapshot,
} from "@/lib/currency";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import { ToolCard, useCopy } from "@/components/tool-shared";

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Live rate",
    title: "Currency Converter",
    intro:
      "টাকা, ডলার, রিয়াল, দিরহামসহ প্রধান সব currency-র live rate দিয়ে convert করুন। Rate আসে open.er-api.com থেকে — কোনো বানানো rate দেখানো হয় না।",
    amount: "পরিমাণ",
    from: "থেকে",
    to: "তে",
    swap: "অদল-বদল",
    result: "ফলাফল",
    loading: "Live rate আনা হচ্ছে…",
    error: "Rate আনা যায়নি। Internet connection যাচাই করে আবার চেষ্টা করুন — ভুল/বানানো rate আমরা দেখাই না।",
    retry: "আবার চেষ্টা করুন",
    updated: "Rate update",
    note: "এটি মধ্যবর্তী (mid-market) rate — bank বা money exchange-এ প্রকৃত rate কিছুটা আলাদা হতে পারে। Rate প্রতিদিন update হয়।",
    popular: "জনপ্রিয় rate (1 USD =)",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. পরিমাণ লিখুন", body: "কত টাকা/ডলার convert করবেন তা লিখুন।" },
      { title: "২. Currency বাছুন", body: "কোন currency থেকে কোনটায় যাবেন বাছুন, ⇄ দিয়ে অদল-বদল করা যায়।" },
      { title: "৩. Live ফলাফল দেখুন", body: "সর্বশেষ rate দিয়ে হিসাব আসবে, rate কখন update হয়েছে তাও দেখাবে।" },
    ],
    faqs: [
      { q: "Rate কোথা থেকে আসে?", a: "open.er-api.com-এর ফ্রি live rate service থেকে, সরাসরি আপনার browser-এ। Rate প্রতিদিন update হয় এবং এক ঘণ্টা পর্যন্ত browser-এ cache থাকে।" },
      { q: "এই rate-এই কি টাকা বদলাতে পারব?", a: "এটি mid-market rate। Bank, money exchange বা mobile banking-এ ফি ও margin-এর কারণে প্রকৃত rate কিছুটা কম-বেশি হবে।" },
      { q: "Rate না এলে কী হবে?", a: "Error দেখাবে এবং আবার চেষ্টার বোতাম থাকবে। আমরা কখনো পুরোনো বা বানানো rate দেখাই না।" },
    ],
  },
  en: {
    badge: "Free · No login · Live rates",
    title: "Currency Converter",
    intro:
      "Convert between Taka, Dollar, Riyal, Dirham and all major currencies with live rates from open.er-api.com — never made-up rates.",
    amount: "Amount",
    from: "From",
    to: "To",
    swap: "Swap",
    result: "Result",
    loading: "Fetching live rates…",
    error: "Could not fetch rates. Check your connection and try again — we never show fake rates.",
    retry: "Try again",
    updated: "Rates updated",
    note: "This is the mid-market rate — banks and money exchanges may give a slightly different rate. Rates update daily.",
    popular: "Popular rates (1 USD =)",
    howTitle: "How to use",
    how: [
      { title: "1. Enter the amount", body: "Type how much you want to convert." },
      { title: "2. Pick currencies", body: "Choose from/to currencies, or tap ⇄ to swap direction." },
      { title: "3. See the live result", body: "Converted with the latest rate, with the update time shown." },
    ],
    faqs: [
      { q: "Where do rates come from?", a: "The free live-rate service at open.er-api.com, fetched directly by your browser. Rates update daily and are cached in your browser for up to an hour." },
      { q: "Can I exchange money at this exact rate?", a: "This is the mid-market rate. Banks, money exchanges and mobile banking add fees and margin, so the real rate will differ slightly." },
      { q: "What if rates fail to load?", a: "You will see an error with a retry button. We never show stale or invented rates." },
    ],
  },
} as const;

const POPULAR = ["BDT", "EUR", "GBP", "INR", "SAR", "AED", "QAR", "MYR"];

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [snapshot, setSnapshot] = useState<RatesSnapshot | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [amountRaw, setAmountRaw] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("BDT");
  const { copiedKey, copy } = useCopy();

  const load = useCallback(async () => {
    setState("loading");
    try {
      setSnapshot(await fetchRates());
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const amount = Number(amountRaw.replace(/,/g, ""));
  const valid = amountRaw.trim() !== "" && Number.isFinite(amount) && amount >= 0;
  const result = snapshot && valid ? convertCurrency(snapshot, amount, from, to) : NaN;
  const rate = snapshot ? unitRate(snapshot, from, to) : NaN;
  const inverse = snapshot ? unitRate(snapshot, to, from) : NaN;
  const available = snapshot
    ? CURRENCIES.filter((cur) => cur.code === snapshot.base || snapshot.rates[cur.code])
    : CURRENCIES;

  function swap() {
    setFrom(to);
    setTo(from);
  }

  const selectClass = "xm-input w-full px-3 py-2.5 text-sm";
  const updatedText =
    snapshot && snapshot.updatedUnix > 0
      ? new Date(snapshot.updatedUnix * 1000).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", {
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
        })
      : "";

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="currency-converter — live rates">
        {state === "loading" && (
          <p className="py-8 text-center text-sm" style={{ color: "var(--xm-muted)" }} role="status">
            {c.loading}
          </p>
        )}
        {state === "error" && (
          <div className="py-6 text-center">
            <p className="mx-auto max-w-sm text-sm font-semibold" style={{ color: "var(--xm-danger)" }}>
              {c.error}
            </p>
            <button type="button" onClick={() => void load()} className="xm-btn-primary mt-4 px-4 py-2 text-sm">
              ↻ {c.retry}
            </button>
          </div>
        )}
        {state === "ready" && snapshot && (
          <>
            <label htmlFor="cur-amount" className="mb-1.5 block text-sm font-bold">
              {c.amount}
            </label>
            <input
              id="cur-amount"
              inputMode="decimal"
              value={amountRaw}
              onChange={(e) => setAmountRaw(e.target.value)}
              className="xm-input xm-mono w-full px-3 py-3 text-lg"
              placeholder="100"
            />
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <div>
                <label htmlFor="cur-from" className="mb-1.5 block text-sm font-bold">
                  {c.from}
                </label>
                <select id="cur-from" value={from} onChange={(e) => setFrom(e.target.value)} className={selectClass}>
                  {available.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.code} — {cur.name[lang]}
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" onClick={swap} className="xm-sm-btn mb-0.5 px-3 py-2.5" aria-label={c.swap} title={c.swap}>
                ⇄
              </button>
              <div>
                <label htmlFor="cur-to" className="mb-1.5 block text-sm font-bold">
                  {c.to}
                </label>
                <select id="cur-to" value={to} onChange={(e) => setTo(e.target.value)} className={selectClass}>
                  {available.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.code} — {cur.name[lang]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className="mt-4 rounded-xl px-4 py-3"
              style={{ background: "var(--xm-soft)", border: "1px solid var(--xm-border)" }}
              role="status"
            >
              <div className="text-xs font-bold" style={{ color: "var(--xm-muted)" }}>
                {c.result}
              </div>
              <div className="xm-mono mt-0.5 break-words text-xl font-bold" style={{ color: "var(--xm-primary)" }}>
                {valid ? `${formatMoney(amount)} ${from} = ${formatMoney(result)} ${to}` : "—"}
              </div>
              <div className="xm-mono mt-1 text-xs" style={{ color: "var(--xm-muted)" }}>
                1 {from} = {formatMoney(rate)} {to} · 1 {to} = {formatMoney(inverse)} {from}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!valid}
                onClick={() => void copy(`${formatMoney(amount)} ${from} = ${formatMoney(result)} ${to}`, "result")}
                className="xm-sm-btn disabled:opacity-50"
              >
                {copiedKey === "result" ? `✓ ${t.copied}` : `⧉ ${t.copy}`}
              </button>
              {updatedText && (
                <span className="text-xs" style={{ color: "var(--xm-muted)" }}>
                  {c.updated}: {updatedText}
                </span>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
              {c.note}
            </p>
          </>
        )}
      </ToolCard>

      <ToolCard title="currency-converter — popular">
        <h3 className="mb-2 text-sm font-bold">{c.popular}</h3>
        {state === "ready" && snapshot ? (
          <ul className="divide-y" style={{ borderColor: "var(--xm-border)" }}>
            {POPULAR.filter((code) => snapshot.rates[code]).map((code) => {
              const def = CURRENCIES.find((cur) => cur.code === code);
              return (
                <li key={code} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <button
                    type="button"
                    className="min-w-0 truncate text-left font-semibold"
                    onClick={() => {
                      setFrom("USD");
                      setTo(code);
                    }}
                  >
                    {code} <span className="font-normal" style={{ color: "var(--xm-muted)" }}>— {def?.name[lang]}</span>
                  </button>
                  <span className="xm-mono flex-none">{formatMoney(snapshot.rates[code])}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm" style={{ color: "var(--xm-muted)" }}>
            {state === "loading" ? c.loading : "—"}
          </p>
        )}
      </ToolCard>
    </div>
  );
}

export default function CurrencyConverterTool() {
  return (
    <ToolShell current="/currency-converter" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
