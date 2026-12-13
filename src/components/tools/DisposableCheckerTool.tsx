"use client";

import { useMemo, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { checkDisposable, type DisposableStatus } from "@/lib/text-tools";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import {
  ListActions,
  StatChips,
  ToolCard,
  downloadText,
  monoTextareaClass,
  useCopy,
} from "@/components/tool-shared";

const EXAMPLE = `rahim@gmail.com
test@mailinator.com
karim@outlook.com
user@10minutemail.com
info@shop.com.bd
yopmail.com
ভুল-ঠিকানা`;

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · একসাথে ৫০০টা পর্যন্ত",
    title: "Disposable Email Checker",
    intro:
      "Email বা domain paste করুন — কোনগুলো অস্থায়ী (disposable / throwaway) তা চিহ্নিত করে দেওয়া হবে। Signup list পরিষ্কার করতে কাজে লাগে।",
    note: "পরিচিত disposable domain-এর list দিয়ে যাচাই হয়। List-এ না থাকা মানেই address-টা স্থায়ী — এমন নিশ্চয়তা দেওয়া যায় না।",
    pasteLabel: "Email / domain paste করুন (এক লাইনে একটা)",
    placeholder: "rahim@gmail.com\ntest@mailinator.com\nshop.com.bd",
    example: "উদাহরণ",
    resultTitle: "ফলাফল",
    empty: "এখনো কিছু নেই। বামে email বা domain paste করলেই ফলাফল আসবে।",
    total: "মোট",
    disposable: "Disposable",
    clean: "Clean (list-এ নেই)",
    invalid: "ভুল format",
    duplicates: "Duplicate বাদ",
    copyClean: "Clean list copy",
    downloadClean: "Clean list",
    statuses: {
      disposable: "⚠ Disposable",
      clean: "✅ Clean",
      invalid: "⚠ ভুল format",
    } satisfies Record<DisposableStatus, string>,
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. Email / domain paste করুন", body: "এক লাইনে একটা করে, একসাথে সর্বোচ্চ ৫০০টা। শুধু domain দিলেও চলবে।" },
      { title: "২. ফলাফল দেখুন", body: "পরিচিত disposable domain হলে সতর্ক চিহ্ন আসবে, বাকিগুলো clean হিসেবে দেখাবে।" },
      { title: "৩. Clean list নিন", body: "Disposable বাদ দিয়ে শুধু clean address গুলো copy বা download করুন।" },
    ],
    faqs: [
      { q: "Disposable email কেন সমস্যা?", a: "এগুলো কয়েক মিনিট/ঘণ্টা পর মুছে যায়। এমন address দিয়ে signup করলে পরে password reset বা গুরুত্বপূর্ণ mail আর পাওয়া যায় না, তাই অনেক site এগুলো block করে।" },
      { q: "“Clean” মানে কি address-টা নিশ্চিত ভালো?", a: "না। Clean মানে শুধু এইটুকু: domain-টা আমাদের পরিচিত disposable list-এ নেই। নতুন বা কম পরিচিত disposable service list-এর বাইরে থাকতে পারে।" },
      { q: "আমার list কি server-এ পাঠানো হয়?", a: "না। এই check পুরোটাই আপনার browser-এ হয় — list কোথাও পাঠানো বা সংরক্ষণ করা হয় না।" },
    ],
  },
  en: {
    badge: "Free · No login · Up to 500 at once",
    title: "Disposable Email Checker",
    intro:
      "Paste emails or domains and see which ones are disposable / throwaway. Handy for cleaning signup lists before they bounce.",
    note: "Checked against a built-in list of known disposable domains. Not being on the list does not guarantee an address is permanent.",
    pasteLabel: "Paste emails / domains (one per line)",
    placeholder: "rahim@gmail.com\ntest@mailinator.com\nshop.com.bd",
    example: "Example",
    resultTitle: "Results",
    empty: "Nothing yet. Paste emails or domains on the left and results will appear here.",
    total: "Total",
    disposable: "Disposable",
    clean: "Clean (not listed)",
    invalid: "Invalid",
    duplicates: "Duplicates removed",
    copyClean: "Copy clean list",
    downloadClean: "Clean list",
    statuses: {
      disposable: "⚠ Disposable",
      clean: "✅ Clean",
      invalid: "⚠ Invalid format",
    } satisfies Record<DisposableStatus, string>,
    howTitle: "How to use",
    how: [
      { title: "1. Paste emails / domains", body: "One per line, up to 500 at a time. Bare domains work too." },
      { title: "2. Read the results", body: "Known disposable domains get a warning mark; everything else shows as clean." },
      { title: "3. Take the clean list", body: "Copy or download only the clean addresses, with disposable ones left out." },
    ],
    faqs: [
      { q: "Why are disposable emails a problem?", a: "They vanish after minutes or hours. Signups made with them can never receive password resets or important mail, so many sites block them." },
      { q: "Does “clean” mean the address is definitely good?", a: "No. Clean only means the domain is not on our known disposable list. New or obscure disposable services may not be listed yet." },
      { q: "Is my list sent to a server?", a: "No. This check runs entirely in your browser — the list is never sent or stored anywhere." },
    ],
  },
} as const;

function statusStyle(status: DisposableStatus): React.CSSProperties {
  switch (status) {
    case "clean":
      return { background: "var(--xm-soft)", color: "var(--xm-primary)" };
    case "disposable":
      return { background: "var(--xm-warn-bg)", color: "var(--xm-warn-ink)" };
    default:
      return { background: "var(--xm-danger-bg)", color: "var(--xm-danger)" };
  }
}

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("");
  const { copiedKey, copy } = useCopy();

  const result = useMemo(() => checkDisposable(input), [input]);
  const cleanList = result.clean.map((e) => e.input).join("\n");
  const hasInput = input.trim() !== "";

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="disposable-checker — paste list" counter={`${result.entries.length}/500`}>
        <label htmlFor="disposable-input" className="mb-1.5 block text-sm font-bold max-lg:text-[13px]">
          {c.pasteLabel}
        </label>
        <textarea
          id="disposable-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={9}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className={`${monoTextareaClass} lg:h-[300px]`}
        />
        <div className="mt-2 flex flex-wrap items-center gap-2 lg:mt-3">
          <button type="button" onClick={() => setInput(EXAMPLE)} className="xm-chip px-2.5 py-1 text-[11px]">
            {c.example}
          </button>
          <button type="button" onClick={() => setInput("")} className="xm-sm-btn">
            {t.clear}
          </button>
        </div>
      </ToolCard>

      <ToolCard title="results — disposable or clean" counter={`${result.clean.length} clean`}>
        <h2 className="mb-2 text-sm font-bold">{c.resultTitle}</h2>
        <StatChips
          items={[
            { label: c.total, value: result.entries.length },
            { label: c.disposable, value: result.disposable.length, danger: true },
            { label: c.clean, value: result.clean.length },
            { label: c.invalid, value: result.invalid.length, danger: true },
            ...(result.duplicatesRemoved > 0
              ? [{ label: c.duplicates, value: result.duplicatesRemoved }]
              : []),
          ]}
        />
        {!hasInput ? (
          <p className="mt-2 text-sm leading-relaxed lg:mt-4" style={{ color: "var(--xm-muted)" }}>
            {c.empty}
          </p>
        ) : (
          <ul className="xm-scroll-list mt-3 max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
            {result.entries.map((entry) => (
              <li
                key={entry.input.toLowerCase()}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2"
                style={{ background: "var(--xm-surface2)" }}
              >
                <span className="xm-mono min-w-0 truncate text-[13px]">{entry.input}</span>
                <span
                  className="flex-none rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={statusStyle(entry.status)}
                >
                  {c.statuses[entry.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 lg:mt-3">
          <ListActions
            lang={lang}
            copyLabel={c.copyClean}
            copied={copiedKey === "clean"}
            disabled={result.clean.length === 0}
            onCopy={() => void copy(cleanList, "clean")}
            onDownload={() =>
              downloadText("codebyxolve-clean-emails.txt", cleanList + "\n")
            }
          />
        </div>
      </ToolCard>
    </div>
  );
}

export default function DisposableCheckerTool() {
  return (
    <ToolShell current="/disposable-checker" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
