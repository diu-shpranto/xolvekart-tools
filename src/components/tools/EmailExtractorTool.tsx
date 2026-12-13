"use client";

import { useMemo, useRef, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { extractEmails } from "@/lib/text-tools";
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

const MAX_FILE_BYTES = 1024 * 1024; // 1MB .txt

const EXAMPLE = `যোগাযোগ: rahim.uddin@gmail.com, অথবা support@shop.com.bd
Order confirm পাঠানো হয়েছে karim+bd@outlook.com ঠিকানায়।
আবার rahim.uddin@gmail.com (duplicate) আর ভুল ঠিকানা bad-format@ এখানে।
Sales: INFO@Company.COM.BD`;

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Browser-এই হয়",
    title: "Email Extractor",
    intro:
      "যেকোনো text paste করুন বা .txt file দিন — ভেতরে থাকা সব email address খুঁজে বের করে পরিষ্কার list বানিয়ে দেওয়া হবে। সব কাজ আপনার browser-এই হয়, text কোথাও পাঠানো হয় না।",
    pasteLabel: "Text paste করুন",
    placeholder: "এখানে যেকোনো লেখা paste করুন — email গুলো নিজে থেকেই বের হয়ে আসবে…",
    upload: "📎 .txt file",
    fileTooBig: "File অনেক বড় — সর্বোচ্চ 1MB .txt দিন।",
    fileLoaded: (name: string) => `File নেওয়া হয়েছে: ${name}`,
    dedupe: "Duplicate বাদ",
    example: "উদাহরণ",
    resultTitle: "পাওয়া email",
    empty: "এখনো কোনো email পাওয়া যায়নি। বামে text paste করলেই এখানে list আসবে।",
    found: "পাওয়া গেছে",
    unique: "Unique",
    duplicates: "Duplicate বাদ",
    truncated: "অনেক বেশি — প্রথম ১০,০০০টা দেখানো হচ্ছে",
    copyAll: "সব copy",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. Text paste / file দিন", body: "Email, chat, document — যেকোনো লেখা paste করুন, অথবা .txt file upload করুন (সর্বোচ্চ 1MB)।" },
      { title: "২. List নিজে তৈরি হবে", body: "সব email address খুঁজে বের করা হবে। Duplicate বাদ option চালু থাকলে একই email একবারই থাকবে।" },
      { title: "৩. Copy / download করুন", body: "পরিষ্কার list এক click-এ copy করুন বা .txt file হিসেবে download করুন।" },
    ],
    faqs: [
      { q: "আমার text কি server-এ পাঠানো হয়?", a: "না। Extraction পুরোটাই আপনার browser-এ হয় — text বা file কোনোটাই server-এ যায় না, কোথাও সংরক্ষণও হয় না।" },
      { q: "কয়টা email বের করা যায়?", a: "একবারে সর্বোচ্চ ১০,০০০টা unique email দেখানো হয়। তার বেশি হলে text ভাগ করে ব্যবহার করুন।" },
      { q: "ভুল format-এর email-ও কি আসবে?", a: "না। শুধু সঠিক format-এর address-ই list-এ আসে — যেমন name@domain.com। অসম্পূর্ণ বা ভুল লেখা বাদ যায়।" },
    ],
  },
  en: {
    badge: "Free · No login · Runs in your browser",
    title: "Email Extractor",
    intro:
      "Paste any text or drop a .txt file — every email address inside is pulled out into a clean list. Everything runs in your browser; your text is never sent anywhere.",
    pasteLabel: "Paste your text",
    placeholder: "Paste any text here — the emails inside will appear automatically…",
    upload: "📎 .txt file",
    fileTooBig: "File too large — max 1MB .txt.",
    fileLoaded: (name: string) => `Loaded file: ${name}`,
    dedupe: "Remove duplicates",
    example: "Example",
    resultTitle: "Extracted emails",
    empty: "No emails found yet. Paste text on the left and the list will appear here.",
    found: "Found",
    unique: "Unique",
    duplicates: "Duplicates removed",
    truncated: "Too many — showing the first 10,000",
    copyAll: "Copy all",
    howTitle: "How to use",
    how: [
      { title: "1. Paste text or add a file", body: "Paste anything — an email, chat log, document — or upload a .txt file (up to 1MB)." },
      { title: "2. The list builds itself", body: "Every email address is extracted. With duplicate removal on, each address appears only once." },
      { title: "3. Copy or download", body: "Copy the clean list with one click, or download it as a .txt file." },
    ],
    faqs: [
      { q: "Is my text sent to a server?", a: "No. Extraction runs entirely in your browser — neither the text nor the file leaves your device, and nothing is stored." },
      { q: "How many emails can it extract?", a: "Up to 10,000 unique addresses at a time. For more, split the text into parts." },
      { q: "Will invalid addresses be included?", a: "No. Only well-formed addresses like name@domain.com make the list; incomplete or broken ones are skipped." },
    ],
  },
} as const;

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("");
  const [dedupe, setDedupe] = useState(true);
  const [fileNote, setFileNote] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { copiedKey, copy } = useCopy();

  const result = useMemo(
    () => extractEmails(input, { dedupe }),
    [input, dedupe],
  );
  const output = result.emails.join("\n");

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setError(c.fileTooBig);
      return;
    }
    const text = await file.text().catch(() => "");
    setInput(text);
    setError("");
    setFileNote(c.fileLoaded(file.name));
  }

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="email-extractor — paste text" counter={`${result.totalFound}`}>
        <label htmlFor="extractor-input" className="mb-1.5 block text-sm font-bold max-lg:text-[13px]">
          {c.pasteLabel}
        </label>
        <textarea
          id="extractor-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={9}
          spellCheck={false}
          className={`${monoTextareaClass} lg:h-[300px]`}
        />
        <div className="mt-2 flex flex-wrap items-center gap-2 lg:mt-3">
          <ToggleChip label={c.dedupe} checked={dedupe} onChange={setDedupe} />
          <button type="button" onClick={() => fileRef.current?.click()} className="xm-sm-btn">
            {c.upload}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,text/plain"
            className="hidden"
            aria-label={c.upload}
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button type="button" onClick={() => setInput(EXAMPLE)} className="xm-chip px-2.5 py-1 text-[11px]">
            {c.example}
          </button>
          <button
            type="button"
            onClick={() => {
              setInput("");
              setFileNote("");
              setError("");
            }}
            className="xm-sm-btn"
          >
            {t.clear}
          </button>
        </div>
        {fileNote && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--xm-primary)" }}>
            {fileNote}
          </p>
        )}
        {error && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--xm-danger)" }} role="alert">
            {error}
          </p>
        )}
      </ToolCard>

      <ToolCard title="extracted — clean list" counter={`${result.emails.length}`}>
        <h2 className="mb-2 text-sm font-bold">{c.resultTitle}</h2>
        <StatChips
          items={[
            { label: c.found, value: result.totalFound },
            { label: c.unique, value: result.emails.length },
            { label: c.duplicates, value: result.duplicatesRemoved },
          ]}
        />
        {result.truncated && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--xm-danger)" }}>
            {c.truncated}
          </p>
        )}
        {result.emails.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed lg:mt-4" style={{ color: "var(--xm-muted)" }}>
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
            disabled={result.emails.length === 0}
            onCopy={() => void copy(output, "all")}
            onDownload={() => downloadText("codebyxolve-extracted-emails.txt", output + "\n")}
          />
        </div>
      </ToolCard>
    </div>
  );
}

export default function EmailExtractorTool() {
  return (
    <ToolShell current="/email-extractor" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
