"use client";

import { useMemo, useRef, useState } from "react";
import {
  MAX_EMAILS,
  chunkEmails,
  invalidEmails,
  parseBulkEmails,
  resultsToText,
  summarize,
  validEmails,
  type EmailCheckResult,
  type EmailCheckStatus,
  type EmailProvider,
} from "@/lib/email-check";
import { STRINGS, type Lang } from "@/lib/i18n";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import {
  StatChips,
  ToolCard,
  downloadText,
  monoTextareaClass,
  useCopy,
} from "@/components/tool-shared";

const EXAMPLE = `rahim.uddin@outlook.com
karim@hotmail.com
sadia@live.com
info@shop.com.bd
test@mailinator.com
bad-format@
user@nonexistent-domain-xyz123.com`;

type ProviderFilter = "all" | EmailProvider;

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · একসাথে ৩০০টা পর্যন্ত",
    title: "Outlook / Hotmail Checker",
    intro:
      "Outlook, Hotmail ও Live address গুলো paste করুন — format ঠিক আছে কিনা আর domain-এ mail server (MX) আছে কিনা যাচাই করে দেওয়া হবে। অন্য provider-এর address-ও একসাথে check করা যায়, provider অনুযায়ী আলাদা করে দেখা যাবে।",
    note: "Format ও domain check হয়; account live/disabled/verify কিনা Microsoft বাইরে থেকে জানায় না — তাই ভুয়া live/disabled label দেওয়া হয় না।",
    pasteLabel: "Email address গুলো paste করুন (এক লাইনে একটা)",
    placeholder: "rahim@outlook.com\nkarim@hotmail.com\nsadia@live.com\nভুল-format@",
    check: "Check করুন",
    checking: "Check হচ্ছে…",
    cancel: "বাতিল",
    example: "উদাহরণ",
    countLine: (n: number) => `${n}টা email`,
    duplicates: (n: number) => `${n}টা duplicate বাদ`,
    truncated: `সর্বোচ্চ ${MAX_EMAILS}টা — বাকিগুলো বাদ গেছে`,
    emptyError: "আগে অন্তত একটা email address paste করুন।",
    rateLimited: "অনেকবার check করা হয়েছে — একটু পরে আবার চেষ্টা করুন।",
    failed: "Check করা যায়নি — internet connection দেখে আবার চেষ্টা করুন।",
    progress: (done: number, total: number) => `${done}/${total} check হয়েছে`,
    resultTitle: "ফলাফল",
    empty: "এখনো check করা হয়নি। Email paste করে “Check করুন” চাপুন — ফলাফল এখানে আসবে।",
    noMatch: "এই provider-এর কোনো result নেই।",
    copyValid: "সঠিকগুলো copy",
    copyInvalid: "ভুলগুলো copy",
    providerLabels: {
      all: "সব provider",
      microsoft: "Outlook/Hotmail",
      gmail: "Gmail",
      yahoo: "Yahoo",
      other: "Other",
    } satisfies Record<ProviderFilter, string>,
    statuses: {
      ok: "✅ Format ঠিক · MX আছে",
      invalid_format: "⚠ Format ভুল",
      no_mx: "❌ MX নেই — mail যাবে না",
      disposable: "⚠ Disposable domain",
      mx_unknown: "⚠ MX যাচাই করা যায়নি",
    } satisfies Record<EmailCheckStatus, string>,
    roleNote: "Role address",
    mxLabel: "Mail server",
    summary: {
      total: "মোট",
      ok: "সঠিক",
      invalidFormat: "Format ভুল",
      noMx: "MX নেই",
      disposable: "Disposable",
      mxUnknown: "যাচাই হয়নি",
    },
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. Email paste করুন", body: "এক লাইনে একটা করে, একসাথে সর্বোচ্চ ৩০০টা address paste করুন। Duplicate নিজে থেকেই বাদ যাবে।" },
      { title: "২. “Check করুন” চাপুন", body: "প্রতিটার format যাচাই হবে, তারপর domain-এ mail server (MX record) আছে কিনা দেখা হবে।" },
      { title: "৩. Provider ধরে list নিন", body: "Outlook/Hotmail, Gmail, Yahoo — provider chip চেপে আলাদা করে দেখুন, তারপর সঠিক/ভুল list copy করুন।" },
    ],
    faqs: [
      { q: "Outlook account live নাকি disabled — জানা যায় না কেন?", a: "Microsoft কোনো account-এর অবস্থা (চালু, disabled, নাকি verification চায়) বাইরের কাউকে জানায় না — এর কোনো public উপায় নেই। যেসব site live/disabled label দেখায়, তারা login/recovery page-এ ঘুরপথে check করে; সেটা প্রায়ই ভুল result দেয়। আমরা ওই পথে যাই না এবং ভুয়া label-ও দিই না। নিজের account হলে সরাসরি login করলেই আসল অবস্থা জানা যাবে।" },
      { q: "“Format ঠিক · MX আছে” মানে কি account-টা সত্যিই আছে?", a: "না। মানে শুধু এইটুকু: address-টার গঠন ঠিক আছে এবং ওই domain-এ mail পাঠানোর server (MX record) আছে। ওই নামে সত্যিই mailbox আছে কিনা তা শুধু Microsoft-ই জানে।" },
      { q: "কোন কোন domain Outlook/Hotmail ধরা হয়?", a: "outlook.com, hotmail.com, live.com, msn.com সহ Microsoft-এর পরিচিত personal domain গুলো। বাকিগুলো Gmail, Yahoo বা Other হিসেবে আলাদা দেখানো হয়।" },
      { q: "আমার email গুলো কি সংরক্ষণ করা হয়?", a: "না। Email গুলো শুধু ওই একটা check-এর জন্যই server-এ পাঠানো হয় (domain-এর MX দেখার জন্য), তারপর ফেলে দেওয়া হয়। Database বা log-এ কিছুই রাখা হয় না।" },
    ],
    disclaimer:
      "XolveInbox Microsoft/Outlook-এর সাথে যুক্ত নয়। শুধু নিজের বা অনুমতিপ্রাপ্ত email list যাচাইয়ে ব্যবহার করুন।",
  },
  en: {
    badge: "Free · No login · Up to 300 at once",
    title: "Outlook / Hotmail Checker",
    intro:
      "Paste Outlook, Hotmail and Live addresses and we check whether the format is valid and the domain has a mail server (MX records). Other providers can be checked in the same list and filtered by provider.",
    note: "Format and domain are checked; Microsoft does not reveal whether an account is live, disabled or needs verification — so no fake live/disabled labels are shown.",
    pasteLabel: "Paste email addresses (one per line)",
    placeholder: "rahim@outlook.com\nkarim@hotmail.com\nsadia@live.com\nbad-format@",
    check: "Check emails",
    checking: "Checking…",
    cancel: "Cancel",
    example: "Example",
    countLine: (n: number) => `${n} email${n === 1 ? "" : "s"}`,
    duplicates: (n: number) => `${n} duplicate${n === 1 ? "" : "s"} removed`,
    truncated: `Max ${MAX_EMAILS} — the rest were dropped`,
    emptyError: "Paste at least one email address first.",
    rateLimited: "Too many checks — please wait a bit and try again.",
    failed: "Check failed — check your connection and try again.",
    progress: (done: number, total: number) => `${done}/${total} checked`,
    resultTitle: "Results",
    empty: "Nothing checked yet. Paste emails and tap “Check emails” — results will appear here.",
    noMatch: "No results for this provider.",
    copyValid: "Copy valid",
    copyInvalid: "Copy invalid",
    providerLabels: {
      all: "All providers",
      microsoft: "Outlook/Hotmail",
      gmail: "Gmail",
      yahoo: "Yahoo",
      other: "Other",
    } satisfies Record<ProviderFilter, string>,
    statuses: {
      ok: "✅ Valid format · MX found",
      invalid_format: "⚠ Invalid format",
      no_mx: "❌ No MX — mail will bounce",
      disposable: "⚠ Disposable domain",
      mx_unknown: "⚠ MX could not be checked",
    } satisfies Record<EmailCheckStatus, string>,
    roleNote: "Role address",
    mxLabel: "Mail server",
    summary: {
      total: "Total",
      ok: "Valid",
      invalidFormat: "Bad format",
      noMx: "No MX",
      disposable: "Disposable",
      mxUnknown: "Unchecked",
    },
    howTitle: "How to use",
    how: [
      { title: "1. Paste emails", body: "One address per line, up to 300 at a time. Duplicates are removed automatically." },
      { title: "2. Tap “Check emails”", body: "Each address's format is validated, then we look up whether its domain publishes mail server (MX) records." },
      { title: "3. Filter by provider", body: "Use the provider chips — Outlook/Hotmail, Gmail, Yahoo — to view each group, then copy the valid or invalid list." },
    ],
    faqs: [
      { q: "Why can't this tell if an Outlook account is live or disabled?", a: "Microsoft does not reveal any account's state (active, disabled, or verification required) to outsiders — there is no public way to know. Sites showing live/disabled labels probe login/recovery pages, which often gives wrong results. We do not do that and never show fake labels. For your own account, signing in directly shows the real state." },
      { q: "Does “valid format · MX found” mean the account exists?", a: "No. It only means the address is well-formed and its domain publishes mail server (MX) records. Whether a mailbox with that exact name exists is known only to Microsoft." },
      { q: "Which domains count as Outlook/Hotmail?", a: "Microsoft's known personal domains — outlook.com, hotmail.com, live.com, msn.com and regional variants. Everything else is grouped as Gmail, Yahoo or Other." },
      { q: "Are my emails stored?", a: "No. Addresses are sent to the server only for that one check (to look up domain MX records) and then discarded. Nothing is kept in a database or logs." },
    ],
    disclaimer:
      "XolveInbox is not affiliated with Microsoft/Outlook. Only verify email lists you own or are authorized to check.",
  },
} as const;

function statusStyle(status: EmailCheckStatus): React.CSSProperties {
  switch (status) {
    case "ok":
      return { background: "var(--xm-soft)", color: "var(--xm-primary)" };
    case "invalid_format":
    case "no_mx":
      return { background: "var(--xm-danger-bg)", color: "var(--xm-danger)" };
    default:
      return { background: "var(--xm-warn-bg)", color: "var(--xm-warn-ink)" };
  }
}

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("");
  const [results, setResults] = useState<EmailCheckResult[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [provider, setProvider] = useState<ProviderFilter>("all");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { copiedKey, copy } = useCopy();

  const parsed = useMemo(() => parseBulkEmails(input), [input]);
  const summary = useMemo(
    () => (results ? summarize(results) : null),
    [results],
  );
  const visible = useMemo(
    () =>
      results
        ? provider === "all"
          ? results
          : results.filter((r) => r.provider === provider)
        : [],
    [results, provider],
  );

  async function runCheck() {
    if (parsed.emails.length === 0) {
      setError(c.emptyError);
      textareaRef.current?.focus();
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setChecking(true);
    setError("");
    setProvider("all");
    setResults([]);
    const total = parsed.emails.length;
    setProgress({ done: 0, total });
    const collected: EmailCheckResult[] = [];
    try {
      for (const chunk of chunkEmails(parsed.emails, 25)) {
        if (controller.signal.aborted) break;
        const res = await fetch("/api/email-check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emails: chunk }),
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => null)) as {
          results?: EmailCheckResult[];
          error?: string;
        } | null;
        if (res.status === 429) {
          setError(c.rateLimited);
          break;
        }
        if (!res.ok || !data?.results) {
          setError(c.failed);
          break;
        }
        collected.push(...data.results);
        setResults([...collected]);
        setProgress({ done: collected.length, total });
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") setError(c.failed);
    } finally {
      setChecking(false);
      abortRef.current = null;
    }
  }

  const providerChips: Array<{ key: ProviderFilter; count: number }> = summary
    ? [
        { key: "all", count: summary.total },
        { key: "microsoft", count: summary.providers.microsoft },
        { key: "gmail", count: summary.providers.gmail },
        { key: "yahoo", count: summary.providers.yahoo },
        { key: "other", count: summary.providers.other },
      ]
    : [];

  return (
    <div className="xm-workspace grid items-start gap-4 lg:grid-cols-2">
      <ToolCard
        title="outlook-checker — format + mx check"
        counter={`${parsed.emails.length}/${MAX_EMAILS}`}
      >
        <label htmlFor="outlook-checker-input" className="mb-2 block text-sm font-bold">
          {c.pasteLabel}
        </label>
        <textarea
          id="outlook-checker-input"
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={8}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className={`${monoTextareaClass} lg:h-[300px]`}
        />
        <div
          className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
          style={{ color: "var(--xm-muted)" }}
        >
          <span>{c.countLine(parsed.emails.length)}</span>
          {parsed.duplicates > 0 && <span>· {c.duplicates(parsed.duplicates)}</span>}
          {parsed.truncated && (
            <span style={{ color: "var(--xm-danger)" }}>· {c.truncated}</span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runCheck()}
            disabled={checking}
            className="xm-btn-primary px-5 py-2.5 text-sm disabled:opacity-60"
          >
            {checking ? c.checking : `⚡ ${c.check}`}
          </button>
          {checking && (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="xm-sm-btn"
              style={{ color: "var(--xm-danger)" }}
            >
              {c.cancel}
            </button>
          )}
          <button type="button" onClick={() => setInput(EXAMPLE)} className="xm-chip px-2.5 py-1 text-[11px]">
            {c.example}
          </button>
          <button
            type="button"
            onClick={() => {
              setInput("");
              setResults(null);
              setError("");
            }}
            className="xm-sm-btn"
          >
            {t.clear}
          </button>
        </div>
        {progress && checking && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--xm-muted)" }} role="status">
            {c.progress(progress.done, progress.total)}
          </p>
        )}
        {error && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--xm-danger)" }} role="alert">
            {error}
          </p>
        )}
      </ToolCard>

      <ToolCard
        title="results — provider wise"
        counter={summary ? `${summary.ok}/${summary.total}` : "—"}
      >
        <h2 className="mb-2 text-sm font-bold">{c.resultTitle}</h2>
        {results === null || summary === null ? (
          <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
            {c.empty}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Provider filter">
              {providerChips.map((chip) => {
                const active = provider === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setProvider(chip.key)}
                    aria-pressed={active}
                    className="rounded-full px-3 py-1.5 text-xs font-bold transition-colors"
                    style={
                      active
                        ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
                        : {
                            background: "var(--xm-surface2)",
                            color: "var(--xm-muted)",
                            border: "1px solid var(--xm-border)",
                          }
                    }
                  >
                    {c.providerLabels[chip.key]} · {chip.count}
                  </button>
                );
              })}
            </div>
            <div className="mt-3">
              <StatChips
                items={[
                  { label: c.summary.total, value: summary.total },
                  { label: c.summary.ok, value: summary.ok },
                  { label: c.summary.invalidFormat, value: summary.invalidFormat, danger: true },
                  { label: c.summary.noMx, value: summary.noMx, danger: true },
                  { label: c.summary.disposable, value: summary.disposable },
                  ...(summary.mxUnknown > 0
                    ? [{ label: c.summary.mxUnknown, value: summary.mxUnknown }]
                    : []),
                ]}
              />
            </div>
            {visible.length === 0 && !checking ? (
              <p className="mt-4 text-sm" style={{ color: "var(--xm-muted)" }}>
                {c.noMatch}
              </p>
            ) : (
              <ul className="xm-scroll-list mt-3 max-h-[320px] space-y-1.5 overflow-y-auto pr-1">
                {visible.map((r) => (
                  <li
                    key={r.email.toLowerCase()}
                    className="rounded-xl px-3 py-2"
                    style={{ background: "var(--xm-surface2)" }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="xm-mono min-w-0 truncate text-[13px]">{r.email}</span>
                      <span
                        className="flex-none rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={statusStyle(r.status)}
                      >
                        {c.statuses[r.status]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--xm-muted)" }}>
                      {c.providerLabels[r.provider]}
                      {r.isRole ? ` · ${c.roleNote}` : ""}
                      {r.mxHosts.length > 0
                        ? ` · ${c.mxLabel}: ${r.mxHosts[0]}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={validEmails(results).length === 0}
                onClick={() => void copy(validEmails(results).join("\n"), "valid")}
                className="xm-btn-primary px-4 py-2 text-sm disabled:opacity-50"
              >
                {copiedKey === "valid" ? `✓ ${t.copied}` : `⧉ ${c.copyValid}`}
              </button>
              <button
                type="button"
                disabled={invalidEmails(results).length === 0}
                onClick={() => void copy(invalidEmails(results).join("\n"), "invalid")}
                className="xm-sm-btn disabled:opacity-50"
              >
                {copiedKey === "invalid" ? `✓ ${t.copied}` : `⧉ ${c.copyInvalid}`}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadText("xolveinbox-outlook-check.txt", resultsToText(results))
                }
                className="xm-sm-btn"
              >
                ⬇ .txt
              </button>
            </div>
          </>
        )}
      </ToolCard>
    </div>
  );
}

export default function OutlookCheckerTool() {
  return (
    <ToolShell current="/outlook-checker" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
