"use client";

import { useMemo, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { dedupeLines } from "@/lib/text-tools";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import {
  ListActions,
  StatChips,
  ToggleChip,
  ToolCard,
  downloadText,
  monoTextareaClass,
  useCopy,
} from "@/components/tool-shared";

const EXAMPLE = `rahim@gmail.com
karim@outlook.com
rahim@gmail.com
Rahim@Gmail.com
  karim@outlook.com

info@shop.com.bd
info@shop.com.bd`;

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Browser-এই হয়",
    title: "Duplicate Remover",
    intro:
      "List paste করুন — duplicate line মুছে পরিষ্কার list পান। Email list, phone number, যেকোনো line-এর জন্যই চলবে। সব কাজ browser-এই হয়, data কোথাও পাঠানো হয় না।",
    pasteLabel: "List paste করুন (এক লাইনে একটা)",
    placeholder: "rahim@gmail.com\nkarim@outlook.com\nrahim@gmail.com",
    trim: "Space কাটুন (trim)",
    caseInsensitive: "বড়/ছোট হাতের অক্ষর এক ধরুন",
    removeEmpty: "খালি line বাদ",
    example: "উদাহরণ",
    resultTitle: "পরিষ্কার list",
    empty: "এখনো কিছু নেই। বামে list paste করলেই duplicate বাদ দিয়ে ফলাফল আসবে।",
    total: "মোট line",
    unique: "Unique",
    removed: "Duplicate বাদ",
    emptyRemoved: "খালি line বাদ",
    copyAll: "সব copy",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. List paste করুন", body: "এক লাইনে একটা করে যেকোনো list paste করুন — email, number, নাম, যা-ই হোক।" },
      { title: "২. Option ঠিক করুন", body: "Trim চালু থাকলে আশপাশের space উপেক্ষা করা হয়। Case option চালু করলে Rahim@ আর rahim@ একই ধরা হয়।" },
      { title: "৩. Copy / download করুন", body: "প্রথমবার যেভাবে এসেছে সেই order-এই unique list copy বা .txt download করুন।" },
    ],
    faqs: [
      { q: "আমার list কি server-এ পাঠানো হয়?", a: "না। Duplicate removal পুরোটাই আপনার browser-এ হয় — list কোথাও পাঠানো বা সংরক্ষণ করা হয় না।" },
      { q: "Order কি বদলে যাবে?", a: "না। প্রতিটা line প্রথমবার যেখানে এসেছে, সেখানেই থাকে — শুধু পরের duplicate গুলো বাদ যায়।" },
      { q: "Email list-এর জন্য কোন option ভালো?", a: "Trim আর case-insensitive দুটোই চালু রাখুন — তাহলে space সহ বা বড় হাতের অক্ষরে লেখা একই email-ও duplicate ধরা পড়বে।" },
    ],
  },
  en: {
    badge: "Free · No login · Runs in your browser",
    title: "Duplicate Remover",
    intro:
      "Paste a list and get it back with duplicate lines removed. Works for email lists, phone numbers, or any lines. Everything runs in your browser — your data is never sent anywhere.",
    pasteLabel: "Paste your list (one per line)",
    placeholder: "rahim@gmail.com\nkarim@outlook.com\nrahim@gmail.com",
    trim: "Trim spaces",
    caseInsensitive: "Ignore letter case",
    removeEmpty: "Remove empty lines",
    example: "Example",
    resultTitle: "Clean list",
    empty: "Nothing yet. Paste a list on the left and the deduped result will appear here.",
    total: "Total lines",
    unique: "Unique",
    removed: "Duplicates removed",
    emptyRemoved: "Empty removed",
    copyAll: "Copy all",
    howTitle: "How to use",
    how: [
      { title: "1. Paste your list", body: "One item per line — emails, numbers, names, anything." },
      { title: "2. Set the options", body: "Trim ignores surrounding spaces. Ignore-case treats Rahim@ and rahim@ as the same line." },
      { title: "3. Copy or download", body: "Get the unique list in first-seen order — copy it or download a .txt file." },
    ],
    faqs: [
      { q: "Is my list sent to a server?", a: "No. Duplicate removal runs entirely in your browser — the list is never sent or stored anywhere." },
      { q: "Will the order change?", a: "No. Each line stays where it first appeared; only later duplicates are removed." },
      { q: "Best options for an email list?", a: "Keep both trim and ignore-case on, so the same address typed with spaces or capital letters still counts as a duplicate." },
    ],
  },
} as const;

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("");
  const [trim, setTrim] = useState(true);
  const [caseInsensitive, setCaseInsensitive] = useState(false);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const { copiedKey, copy } = useCopy();

  const result = useMemo(
    () => dedupeLines(input, { trim, caseInsensitive, removeEmpty }),
    [input, trim, caseInsensitive, removeEmpty],
  );
  const output = result.lines.join("\n");
  const hasInput = input.trim() !== "";

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="duplicate-remover — paste list" counter={`${result.totalLines}`}>
        <label htmlFor="dedupe-input" className="mb-1.5 block text-sm font-bold max-lg:text-[13px]">
          {c.pasteLabel}
        </label>
        <textarea
          id="dedupe-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={9}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className={`${monoTextareaClass} max-lg:!h-[84px] lg:h-[300px]`}
        />
        <div className="mt-2 flex flex-wrap items-center gap-2 lg:mt-3">
          <ToggleChip label={c.trim} checked={trim} onChange={setTrim} />
          <ToggleChip
            label={c.caseInsensitive}
            checked={caseInsensitive}
            onChange={setCaseInsensitive}
          />
          <ToggleChip label={c.removeEmpty} checked={removeEmpty} onChange={setRemoveEmpty} />
          <button type="button" onClick={() => setInput(EXAMPLE)} className="xm-chip px-2.5 py-1 text-[11px]">
            {c.example}
          </button>
          <button type="button" onClick={() => setInput("")} className="xm-sm-btn">
            {t.clear}
          </button>
        </div>
      </ToolCard>

      <ToolCard title="clean list — duplicates removed" counter={`${result.uniqueLines}`}>
        <h2 className="mb-1.5 text-sm font-bold lg:mb-2">{c.resultTitle}</h2>
        <StatChips
          items={[
            { label: c.total, value: hasInput ? result.totalLines : 0 },
            { label: c.unique, value: result.uniqueLines },
            { label: c.removed, value: result.duplicatesRemoved, danger: true },
            { label: c.emptyRemoved, value: result.emptyRemoved },
          ]}
        />
        {!hasInput ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed lg:mt-4" style={{ color: "var(--xm-muted)" }}>
            {c.empty}
          </p>
        ) : (
          <textarea
            readOnly
            value={output}
            rows={9}
            aria-label={c.resultTitle}
            className={`${monoTextareaClass} mt-2 max-lg:!h-[84px] lg:mt-3 lg:h-[252px]`}
            onFocus={(e) => e.target.select()}
          />
        )}
        <div className="mt-2 lg:mt-3">
          <ListActions
            lang={lang}
            copyLabel={c.copyAll}
            copied={copiedKey === "all"}
            disabled={result.lines.length === 0}
            onCopy={() => void copy(output, "all")}
            onDownload={() => downloadText("codebyxolve-clean-list.txt", output + "\n")}
          />
        </div>
      </ToolCard>
    </div>
  );
}

export default function DuplicateRemoverTool() {
  return (
    <ToolShell current="/duplicate-remover" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
