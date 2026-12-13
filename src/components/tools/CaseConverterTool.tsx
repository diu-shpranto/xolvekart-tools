"use client";

import { useMemo, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { CASE_KINDS, convertAllCases, type CaseKind } from "@/lib/case-convert";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import { ToolCard, useCopy } from "@/components/tool-shared";

const CASE_LABELS: Record<CaseKind, string> = {
  upper: "UPPERCASE",
  lower: "lowercase",
  title: "Title Case",
  sentence: "Sentence case",
  camel: "camelCase",
  pascal: "PascalCase",
  snake: "snake_case",
  kebab: "kebab-case",
};

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Browser-এই হয়",
    title: "Case Converter",
    intro:
      "Text লিখুন — UPPERCASE, lowercase, Title Case, camelCase, snake_case সহ সব format একসাথে পাবেন। যেটা লাগবে copy করুন। লেখা কোথাও পাঠানো হয় না।",
    label: "আপনার text",
    placeholder: "যেমন: hello world from code by xolve",
    example: "উদাহরণ",
    empty: "বামে text লিখলেই সব format এখানে আসবে।",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. Text লিখুন", body: "যেকোনো লেখা paste করুন — বাক্য, title বা variable-এর নাম।" },
      { title: "২. সব format দেখুন", body: "৮ ধরনের case একসাথে তৈরি হবে, লিখতে লিখতেই update হবে।" },
      { title: "৩. Copy করুন", body: "যে format-টা লাগবে তার পাশের copy বোতাম চাপুন।" },
    ],
    faqs: [
      { q: "আমার লেখা কি server-এ পাঠানো হয়?", a: "না। Conversion পুরোটাই আপনার browser-এ হয় — লেখা কোথাও পাঠানো বা সংরক্ষণ করা হয় না।" },
      { q: "camelCase আর PascalCase-এর পার্থক্য কী?", a: "camelCase-এ প্রথম শব্দ ছোট হাতের (myVariable), PascalCase-এ প্রতিটি শব্দ বড় হাতের শুরু (MyVariable)।" },
      { q: "বাংলা লেখায় কি কাজ করে?", a: "বাংলা অক্ষরে বড়/ছোট হাতের পার্থক্য নেই, তাই case বদল মূলত English text-এর জন্য।" },
    ],
  },
  en: {
    badge: "Free · No login · Runs in your browser",
    title: "Case Converter",
    intro:
      "Type any text and get UPPERCASE, lowercase, Title Case, camelCase, snake_case and more — all at once. Copy the one you need. Your text is never sent anywhere.",
    label: "Your text",
    placeholder: "e.g. hello world from code by xolve",
    example: "Example",
    empty: "Type text on the left and every format will appear here.",
    howTitle: "How to use",
    how: [
      { title: "1. Enter text", body: "Paste anything — a sentence, a title, or a variable name." },
      { title: "2. See every format", body: "All 8 cases are generated at once and update as you type." },
      { title: "3. Copy", body: "Hit the copy button next to the format you need." },
    ],
    faqs: [
      { q: "Is my text sent to a server?", a: "No. Conversion happens entirely in your browser — your text is never sent anywhere or stored." },
      { q: "camelCase vs PascalCase?", a: "camelCase starts lowercase (myVariable); PascalCase capitalizes every word (MyVariable)." },
      { q: "Does it work on Bangla text?", a: "Bangla script has no letter case, so case conversion mainly applies to English text." },
    ],
  },
} as const;

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("");
  const { copiedKey, copy } = useCopy();
  const results = useMemo(() => convertAllCases(input), [input]);

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="case-converter — text">
        <label htmlFor="cc-input" className="mb-2 block text-sm font-bold">
          {c.label}
        </label>
        <textarea
          id="cc-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={6}
          className="xm-input w-full resize-y p-3 text-sm leading-relaxed max-lg:h-[120px]"
        />
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setInput("hello world from code by xolve. this is a test!")}
            className="xm-sm-btn"
          >
            {c.example}
          </button>
          <button
            type="button"
            onClick={() => setInput("")}
            disabled={!input}
            className="xm-sm-btn disabled:opacity-50"
          >
            {t.clear}
          </button>
        </div>
      </ToolCard>

      <ToolCard title="case-converter — results" counter="8">
        {input.trim() === "" ? (
          <p className="py-6 text-center text-sm" style={{ color: "var(--xm-muted)" }}>
            {c.empty}
          </p>
        ) : (
          <ul className="space-y-2">
            {CASE_KINDS.map((kind) => (
              <li
                key={kind}
                className="rounded-xl px-3 py-2.5"
                style={{ background: "var(--xm-surface2)", border: "1px solid var(--xm-border)" }}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="xm-mono text-xs font-bold" style={{ color: "var(--xm-primary)" }}>
                    {CASE_LABELS[kind]}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copy(results[kind], kind)}
                    className="xm-sm-btn flex-none"
                    aria-label={`${t.copy} ${CASE_LABELS[kind]}`}
                  >
                    {copiedKey === kind ? `✓ ${t.copied}` : `⧉ ${t.copy}`}
                  </button>
                </div>
                <p className="break-words text-sm leading-relaxed">{results[kind] || "—"}</p>
              </li>
            ))}
          </ul>
        )}
      </ToolCard>
    </div>
  );
}

export default function CaseConverterTool() {
  return (
    <ToolShell current="/case-converter" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
