"use client";

import { useMemo, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { analyzeText } from "@/lib/word-count";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import { ToolCard } from "@/components/tool-shared";

const EXAMPLE_BN =
  "ঢাকা বাংলাদেশের রাজধানী। এটি একটি ব্যস্ত শহর, যেখানে প্রতিদিন লক্ষ লক্ষ মানুষ কাজের জন্য ছুটে চলে। ঢাকার যানজট একটি বড় সমস্যা, তবে শহরটির প্রাণচাঞ্চল্য সবার মন কাড়ে।";

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Browser-এই হয়",
    title: "Word Counter",
    intro:
      "বাংলা বা English লেখা paste করুন — শব্দ, অক্ষর, বাক্য, অনুচ্ছেদ, পড়ার সময় আর সবচেয়ে বেশি ব্যবহৃত শব্দ সাথে সাথে দেখুন। লেখা কোথাও পাঠানো হয় না।",
    label: "আপনার লেখা",
    placeholder: "এখানে লেখা paste করুন বা লিখুন — হিসাব নিজে নিজে হবে…",
    example: "উদাহরণ",
    stats: {
      words: "শব্দ",
      characters: "অক্ষর (space সহ)",
      charactersNoSpaces: "অক্ষর (space ছাড়া)",
      sentences: "বাক্য",
      paragraphs: "অনুচ্ছেদ",
      lines: "লাইন",
      reading: "পড়ার সময়",
      speaking: "বলার সময়",
    },
    minutes: "মিনিট",
    seconds: "সেকেন্ড",
    topWords: "সবচেয়ে বেশি ব্যবহৃত শব্দ",
    topEmpty: "লেখা দিলে এখানে keyword density দেখাবে (সাধারণ শব্দ বাদ দিয়ে)।",
    densityNote: "Density = মোট শব্দের শতকরা হার।",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. লেখা paste করুন", body: "Essay, post, article — বাংলা বা English যেকোনো লেখা paste করুন।" },
      { title: "২. হিসাব দেখুন", body: "শব্দ, অক্ষর, বাক্য, অনুচ্ছেদ আর পড়া/বলার আনুমানিক সময় সাথে সাথে আসবে।" },
      { title: "৩. Keyword যাচাই করুন", body: "কোন শব্দ কতবার এসেছে আর density কত — SEO বা লেখার ভারসাম্য বুঝতে কাজে লাগবে।" },
    ],
    faqs: [
      { q: "আমার লেখা কি server-এ পাঠানো হয়?", a: "না। সব হিসাব আপনার browser-এই হয় — লেখা কোথাও পাঠানো বা সংরক্ষণ করা হয় না।" },
      { q: "বাংলা লেখাও কি ঠিকমতো গোনা হয়?", a: "হ্যাঁ। বাংলা যুক্তাক্ষর ও কার-চিহ্নসহ শব্দ গোনা হয়, আর দাঁড়ি (।) বাক্যের শেষ হিসেবে ধরা হয়।" },
      { q: "পড়ার সময় কীভাবে হিসাব হয়?", a: "গড়ে মিনিটে ২০০ শব্দ পড়া আর ১৩০ শব্দ বলা ধরে আনুমানিক সময় দেখানো হয়।" },
    ],
  },
  en: {
    badge: "Free · No login · Runs in your browser",
    title: "Word Counter",
    intro:
      "Paste Bangla or English text and instantly see words, characters, sentences, paragraphs, reading time and your most-used words. Your text is never sent anywhere.",
    label: "Your text",
    placeholder: "Paste or type your text here — counts update as you type…",
    example: "Example",
    stats: {
      words: "Words",
      characters: "Characters (with spaces)",
      charactersNoSpaces: "Characters (no spaces)",
      sentences: "Sentences",
      paragraphs: "Paragraphs",
      lines: "Lines",
      reading: "Reading time",
      speaking: "Speaking time",
    },
    minutes: "min",
    seconds: "sec",
    topWords: "Most-used words",
    topEmpty: "Add some text to see keyword density here (common words excluded).",
    densityNote: "Density = percentage of all words.",
    howTitle: "How to use",
    how: [
      { title: "1. Paste your text", body: "An essay, post or article — Bangla or English, anything works." },
      { title: "2. See the counts", body: "Words, characters, sentences, paragraphs and estimated reading/speaking time appear instantly." },
      { title: "3. Check keywords", body: "See how often each word appears and its density — handy for SEO and balanced writing." },
    ],
    faqs: [
      { q: "Is my text sent to a server?", a: "No. All counting happens in your browser — your text is never sent anywhere or stored." },
      { q: "Does it count Bangla text correctly?", a: "Yes. Bangla words with conjuncts and vowel signs are counted as single words, and the danda (।) counts as a sentence end." },
      { q: "How is reading time calculated?", a: "It assumes an average of 200 words per minute for reading and 130 for speaking." },
    ],
  },
} as const;

function formatDuration(minutes: number, c: (typeof COPY)["bn" | "en"]): string {
  if (minutes <= 0) return `0 ${c.seconds}`;
  if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))} ${c.seconds}`;
  const whole = Math.floor(minutes);
  const secs = Math.round((minutes - whole) * 60);
  return secs > 0 ? `${whole} ${c.minutes} ${secs} ${c.seconds}` : `${whole} ${c.minutes}`;
}

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("");
  const stats = useMemo(() => analyzeText(input), [input]);

  const tiles: Array<{ label: string; value: string }> = [
    { label: c.stats.words, value: stats.words.toLocaleString("en-US") },
    { label: c.stats.characters, value: stats.characters.toLocaleString("en-US") },
    { label: c.stats.charactersNoSpaces, value: stats.charactersNoSpaces.toLocaleString("en-US") },
    { label: c.stats.sentences, value: stats.sentences.toLocaleString("en-US") },
    { label: c.stats.paragraphs, value: stats.paragraphs.toLocaleString("en-US") },
    { label: c.stats.lines, value: stats.lines.toLocaleString("en-US") },
    { label: c.stats.reading, value: formatDuration(stats.readingMinutes, c) },
    { label: c.stats.speaking, value: formatDuration(stats.speakingMinutes, c) },
  ];

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="word-counter — text" counter={`${stats.words}`}>
        <label htmlFor="wc-input" className="mb-2 block text-sm font-bold">
          {c.label}
        </label>
        <textarea
          id="wc-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={10}
          className="xm-input w-full resize-y p-3 text-sm leading-relaxed max-lg:h-[120px]"
        />
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setInput(EXAMPLE_BN)} className="xm-sm-btn">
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

      <div className="space-y-4">
        <ToolCard title="word-counter — stats">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-xl px-3 py-2.5 text-center"
                style={{ background: "var(--xm-surface2)", border: "1px solid var(--xm-border)" }}
              >
                <div className="xm-mono text-lg font-bold leading-tight" style={{ color: "var(--xm-primary)" }}>
                  {tile.value}
                </div>
                <div className="mt-0.5 text-[11px] leading-tight" style={{ color: "var(--xm-muted)" }}>
                  {tile.label}
                </div>
              </div>
            ))}
          </div>
        </ToolCard>

        <ToolCard title="word-counter — keyword density">
          <h3 className="mb-2 text-sm font-bold">{c.topWords}</h3>
          {stats.topWords.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--xm-muted)" }}>
              {c.topEmpty}
            </p>
          ) : (
            <>
              <ul className="space-y-1.5">
                {stats.topWords.map((w) => (
                  <li key={w.word} className="flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate font-semibold">{w.word}</span>
                    <span className="xm-mono text-xs" style={{ color: "var(--xm-muted)" }}>
                      ×{w.count}
                    </span>
                    <span
                      className="h-2 w-20 flex-none overflow-hidden rounded-full sm:w-28"
                      style={{ background: "var(--xm-surface2)" }}
                      aria-hidden
                    >
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${Math.min(100, w.density * 4)}%`,
                          background: "var(--xm-primary)",
                        }}
                      />
                    </span>
                    <span className="xm-mono w-14 flex-none text-right text-xs">{w.density}%</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs" style={{ color: "var(--xm-muted)" }}>
                {c.densityNote}
              </p>
            </>
          )}
        </ToolCard>
      </div>
    </div>
  );
}

export default function WordCounterTool() {
  return (
    <ToolShell current="/word-counter" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
