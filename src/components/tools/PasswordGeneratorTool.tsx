"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import {
  DEFAULT_PASSWORD_OPTIONS,
  entropyBits,
  generatePasswords,
  strengthLevel,
  type PasswordOptions,
} from "@/lib/password";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import { ToggleChip, ToolCard, useCopy } from "@/components/tool-shared";

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Browser-এই তৈরি হয়",
    title: "Password Generator",
    intro:
      "শক্তিশালী random password তৈরি করুন — crypto.getRandomValues দিয়ে আপনার browser-এই। Password কোথাও পাঠানো বা সংরক্ষণ করা হয় না।",
    length: "দৈর্ঘ্য",
    lower: "ছোট হাতের abc",
    upper: "বড় হাতের ABC",
    digits: "সংখ্যা 123",
    symbols: "চিহ্ন !@#",
    ambiguous: "গোলমেলে অক্ষর বাদ (0 O l 1)",
    generate: "নতুন password বানান",
    copyAll: "সব copy",
    strength: "শক্তি",
    bits: "bits entropy",
    levels: { weak: "দুর্বল", fair: "মোটামুটি", strong: "শক্তিশালী", "very-strong": "খুব শক্তিশালী" },
    pickOne: "কমপক্ষে একটা ধরন চালু রাখুন।",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. দৈর্ঘ্য ও ধরন বাছুন", body: "Slider দিয়ে ৮–৬৪ অক্ষর বাছুন, কোন ধরনের অক্ষর থাকবে তা চালু/বন্ধ করুন।" },
      { title: "২. Password তৈরি হবে", body: "একসাথে ৫টা password আসবে। Entropy যত বেশি, password তত শক্তিশালী — ১৬+ অক্ষর ভালো।" },
      { title: "৩. Copy করে ব্যবহার করুন", body: "পছন্দেরটা copy করে account-এ বসান। এই page বন্ধ করলেই password হারিয়ে যাবে — কোথাও save থাকে না।" },
    ],
    faqs: [
      { q: "Password কি server-এ পাঠানো বা save করা হয়?", a: "না। Password আপনার browser-এই তৈরি হয় (crypto.getRandomValues) — server-এ পাঠানোও হয় না, কোথাও সংরক্ষণও হয় না।" },
      { q: "কত লম্বা password নিরাপদ?", a: "সাধারণ account-এর জন্য কমপক্ষে ১৬ অক্ষর, সব ধরনের অক্ষর মিলিয়ে। Entropy ১০০ bits-এর বেশি হলে খুব শক্তিশালী ধরা হয়।" },
      { q: "“গোলমেলে অক্ষর বাদ” মানে কী?", a: "0/O, 1/l/I-এর মতো দেখতে একই রকম অক্ষর বাদ দেওয়া হয়, যাতে হাতে লিখে বা পড়ে বসাতে ভুল না হয়।" },
    ],
  },
  en: {
    badge: "Free · No login · Generated in your browser",
    title: "Password Generator",
    intro:
      "Generate strong random passwords with crypto.getRandomValues, right in your browser. Passwords are never sent anywhere or stored.",
    length: "Length",
    lower: "Lowercase abc",
    upper: "Uppercase ABC",
    digits: "Digits 123",
    symbols: "Symbols !@#",
    ambiguous: "Exclude ambiguous (0 O l 1)",
    generate: "Generate new passwords",
    copyAll: "Copy all",
    strength: "Strength",
    bits: "bits of entropy",
    levels: { weak: "Weak", fair: "Fair", strong: "Strong", "very-strong": "Very strong" },
    pickOne: "Keep at least one character type on.",
    howTitle: "How to use",
    how: [
      { title: "1. Pick length & types", body: "Use the slider for 8–64 characters and toggle which character types are included." },
      { title: "2. Passwords appear", body: "Five passwords at once. Higher entropy means a stronger password — 16+ characters is a good default." },
      { title: "3. Copy and use", body: "Copy the one you like into your account. Closing this page discards them — nothing is saved anywhere." },
    ],
    faqs: [
      { q: "Are passwords sent to a server or stored?", a: "No. Passwords are generated in your browser with crypto.getRandomValues — never sent to a server and never stored." },
      { q: "How long should a password be?", a: "At least 16 characters with all character types for regular accounts. Over 100 bits of entropy counts as very strong." },
      { q: "What does “exclude ambiguous” do?", a: "It removes look-alike characters such as 0/O and 1/l/I, so reading or typing the password by hand is less error-prone." },
    ],
  },
} as const;

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS);
  const [passwords, setPasswords] = useState<string[]>([]);
  const { copiedKey, copy } = useCopy();

  const anyType = options.lower || options.upper || options.digits || options.symbols;
  const bits = useMemo(() => entropyBits(options), [options]);
  const level = strengthLevel(bits);
  const meterPct = Math.min(100, Math.round((bits / 128) * 100));
  const meterColor =
    level === "weak"
      ? "var(--xm-danger)"
      : level === "fair"
        ? "var(--xm-warn-ink)"
        : "var(--xm-primary)";

  const regenerate = useCallback((opts: PasswordOptions) => {
    setPasswords(generatePasswords(opts, 5));
  }, []);

  useEffect(() => {
    regenerate(DEFAULT_PASSWORD_OPTIONS);
  }, [regenerate]);

  function update(patch: Partial<PasswordOptions>) {
    const next = { ...options, ...patch };
    setOptions(next);
    regenerate(next);
  }

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="password-generator — options" counter={`${options.length}`}>
        <label htmlFor="pw-length" className="mb-1 flex items-center justify-between text-sm font-bold">
          {c.length}
          <span className="xm-mono text-base" style={{ color: "var(--xm-primary)" }}>
            {options.length}
          </span>
        </label>
        <input
          id="pw-length"
          type="range"
          min={8}
          max={64}
          value={options.length}
          onChange={(e) => update({ length: Number(e.target.value) })}
          className="w-full accent-[var(--xm-primary)]"
        />
        <div className="mt-3 flex flex-wrap gap-1.5">
          <ToggleChip label={c.lower} checked={options.lower} onChange={(v) => update({ lower: v })} />
          <ToggleChip label={c.upper} checked={options.upper} onChange={(v) => update({ upper: v })} />
          <ToggleChip label={c.digits} checked={options.digits} onChange={(v) => update({ digits: v })} />
          <ToggleChip label={c.symbols} checked={options.symbols} onChange={(v) => update({ symbols: v })} />
          <ToggleChip
            label={c.ambiguous}
            checked={options.excludeAmbiguous}
            onChange={(v) => update({ excludeAmbiguous: v })}
          />
        </div>
        {!anyType && (
          <p className="mt-3 text-sm font-semibold" style={{ color: "var(--xm-danger)" }}>
            {c.pickOne}
          </p>
        )}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-bold">{c.strength}</span>
            <span style={{ color: "var(--xm-muted)" }}>
              {c.levels[level]} · {bits} {c.bits}
            </span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full"
            style={{ background: "var(--xm-surface2)" }}
            role="meter"
            aria-valuenow={bits}
            aria-label={`${c.strength}: ${c.levels[level]}, ${bits} ${c.bits}`}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${meterPct}%`, background: meterColor }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => regenerate(options)}
          disabled={!anyType}
          className="xm-btn-primary mt-5 w-full px-4 py-2.5 text-sm disabled:opacity-50"
        >
          ↻ {c.generate}
        </button>
      </ToolCard>

      <ToolCard title="password-generator — results" counter="5">
        <ul className="space-y-2">
          {passwords.map((pw, i) => (
            <li
              key={`${i}-${pw}`}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5"
              style={{ background: "var(--xm-surface2)", border: "1px solid var(--xm-border)" }}
            >
              <code className="xm-mono min-w-0 flex-1 break-all text-[13px] leading-snug">{pw}</code>
              <button
                type="button"
                onClick={() => void copy(pw, `pw-${i}`)}
                className="xm-sm-btn flex-none"
                aria-label={`${t.copy} ${i + 1}`}
              >
                {copiedKey === `pw-${i}` ? `✓ ${t.copied}` : `⧉ ${t.copy}`}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => void copy(passwords.join("\n"), "all")}
          disabled={passwords.length === 0}
          className="xm-sm-btn mt-3 disabled:opacity-50"
        >
          {copiedKey === "all" ? `✓ ${t.copied}` : `⧉ ${c.copyAll}`}
        </button>
      </ToolCard>
    </div>
  );
}

export default function PasswordGeneratorTool() {
  return (
    <ToolShell current="/password-generator" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
