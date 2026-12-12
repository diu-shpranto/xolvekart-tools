"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  MAX_EMAILS,
  filterResults,
  invalidEmails,
  parseBulkEmails,
  resultsToText,
  summarize,
  validEmails,
  type EmailCheckResult,
  type EmailCheckStatus,
} from "@/lib/email-check";
import { STRINGS } from "@/lib/i18n";
import { usePrefs } from "@/lib/use-prefs";
import ToolNav from "@/components/ToolNav";

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · একসাথে ৩০০টা পর্যন্ত",
    title: "Gmail / Email Checker",
    intro:
      "Email address গুলো paste করুন — format ঠিক আছে কিনা আর domain-এ mail server (MX) আছে কিনা যাচাই করে দেওয়া হবে। Disposable domain আর role address-ও চিহ্নিত করা হয়।",
    honestTitle: "সৎভাবে জেনে রাখুন",
    honestBody:
      "এই tool format ও domain check করে; Gmail account disabled/verify কিনা Google বাইরে থেকে জানায় না, তাই সেটা নিশ্চিত বলা যায় না — নিজের account হলে login করে দেখুন। যেসব site “disabled / verify” label দেখায়, তারা অনুমান বা ঘুরপথে check করে — প্রায়ই ভুল হয়। আমরা ভুয়া label দিই না।",
    pasteLabel: "Email address গুলো paste করুন (এক লাইনে একটা)",
    placeholder:
      "rahim@gmail.com\nkarim@company.com.bd\ninfo@shop.com\nভুল-format@",
    check: "Check করুন",
    checking: "Check হচ্ছে…",
    exampleLabel: "উদাহরণ:",
    countLine: (n: number) => `${n}টা email`,
    duplicates: (n: number) => `${n}টা duplicate বাদ`,
    truncated: `সর্বোচ্চ ${MAX_EMAILS}টা — বাকিগুলো বাদ গেছে`,
    emptyError: "আগে অন্তত একটা email address paste করুন।",
    rateLimited: "অনেকবার check করা হয়েছে — একটু পরে আবার চেষ্টা করুন।",
    failed: "Check করা যায়নি — internet connection দেখে আবার চেষ্টা করুন।",
    summaryTitle: "ফলাফল",
    emptyTitle: "এখনো check করা হয়নি",
    emptyBody: "বামে email paste করে “Check করুন” চাপুন — ফলাফল এখানে দেখা যাবে।",
    searchPlaceholder: "Email দিয়ে খুঁজুন…",
    noMatch: "এই email-এর কোনো result নেই।",
    copyValid: "সঠিকগুলো copy",
    copyInvalid: "ভুলগুলো copy",
    download: ".txt download",
    statuses: {
      ok: "✅ Format ঠিক · MX আছে",
      invalid_format: "⚠ Format ভুল",
      no_mx: "❌ MX নেই — mail যাবে না",
      disposable: "⚠ Disposable domain",
      mx_unknown: "⚠ MX যাচাই করা যায়নি",
    } satisfies Record<EmailCheckStatus, string>,
    gmailNote: "Gmail domain",
    roleNote: "Role address",
    mxLabel: "Mail server",
    summaryLabels: {
      total: "মোট",
      ok: "সঠিক",
      invalidFormat: "Format ভুল",
      noMx: "MX নেই",
      disposable: "Disposable",
      mxUnknown: "যাচাই হয়নি",
      gmail: "Gmail",
      role: "Role",
    },
    howTitle: "কীভাবে ব্যবহার করবেন",
    howSteps: [
      {
        title: "১. Email paste করুন",
        body: "এক লাইনে একটা করে, একসাথে সর্বোচ্চ ৩০০টা email address paste করুন। Comma দিয়েও আলাদা করা চলবে, duplicate নিজে থেকেই বাদ যাবে।",
      },
      {
        title: "২. “Check করুন” চাপুন",
        body: "প্রতিটার format যাচাই হবে, তারপর domain-এ mail server (MX record) আছে কিনা দেখা হবে। Disposable domain হলে সতর্ক করা হবে।",
      },
      {
        title: "৩. List copy / download করুন",
        body: "সঠিক আর ভুল email-এর list আলাদা করে copy করুন, অথবা পুরো report .txt ফাইলে download করুন।",
      },
    ],
    faqTitle: "সাধারণ প্রশ্ন",
    faqs: [
      {
        q: "Gmail account disabled নাকি verify লাগবে — এটা জানা যায় না কেন?",
        a: "Google কোনো account-এর অবস্থা (চালু, disabled, নাকি verification চায়) বাইরের কাউকে জানায় না — এর কোনো public উপায় নেই। যেসব “Gmail checker” site disabled/verify label দেখায়, তারা Google-এর recovery/login page-এ ঘুরপথে check করে; সেটা প্রায়ই ভুল result দেয় আর Google block-ও করে। আমরা ওই পথে যাই না এবং ভুয়া label-ও দিই না। নিজের account হলে সরাসরি login করলেই আসল অবস্থা জানা যাবে।",
      },
      {
        q: "“Format ঠিক · MX আছে” মানে কি account-টা সত্যিই আছে?",
        a: "না। মানে শুধু এইটুকু: address-টার গঠন ঠিক আছে এবং ওই domain-এ mail পাঠানোর server (MX record) আছে। ওই নামে সত্যিই mailbox/account আছে কিনা তা এখান থেকে জানা যায় না — সেটা শুধু ওই provider-ই জানে।",
      },
      {
        q: "MX নেই মানে কী?",
        a: "ওই domain-এ mail গ্রহণ করার কোনো server ঘোষণা করা নেই — ওই address-এ mail পাঠালে ফেরত আসবে (bounce)। Domain-টা ভুল লেখা হয়েছে কিনা, অথবা domain-টাই আর নেই কিনা, সেটা দেখুন।",
      },
      {
        q: "Disposable domain কেন সতর্ক করা হয়?",
        a: "Disposable (অস্থায়ী) email কয়েক মিনিট/ঘণ্টা পর মুছে যায়। Signup-এ এমন address দিলে পরে password reset বা গুরুত্বপূর্ণ mail আর পাওয়া যায় না, তাই অনেক site এগুলো block করে।",
      },
      {
        q: "আমার email গুলো কি সংরক্ষণ করা হয়?",
        a: "না। Email গুলো শুধু ওই একটা check-এর জন্যই server-এ পাঠানো হয় (domain-এর MX দেখার জন্য), তারপর ফেলে দেওয়া হয়। Database বা log-এ কিছুই রাখা হয় না।",
      },
      {
        q: "একসাথে কয়টা email check করা যায়?",
        a: "একবারে সর্বোচ্চ ৩০০টা। তার বেশি হলে ভাগ করে check করুন।",
      },
    ],
    disclaimer:
      "XolveMail Google/Gmail-এর সাথে যুক্ত নয়। শুধু নিজের বা অনুমতিপ্রাপ্ত email list যাচাইয়ে ব্যবহার করুন।",
  },
  en: {
    badge: "Free · No login · Up to 300 at once",
    title: "Gmail / Email Checker",
    intro:
      "Paste email addresses and we check whether the format is valid and the domain has a mail server (MX records). Disposable domains and role addresses are flagged too.",
    honestTitle: "Honest note",
    honestBody:
      "This tool checks format and domain. Whether a Gmail account is disabled or needs verification is not something Google reveals to outsiders, so it cannot be stated for sure — if it is your account, log in to see. Sites that show “disabled / verify” labels are guessing or probing around Google, and are often wrong. We do not show fake labels.",
    pasteLabel: "Paste email addresses (one per line)",
    placeholder:
      "rahim@gmail.com\nkarim@company.com.bd\ninfo@shop.com\nbad-format@",
    check: "Check emails",
    checking: "Checking…",
    exampleLabel: "Example:",
    countLine: (n: number) => `${n} email${n === 1 ? "" : "s"}`,
    duplicates: (n: number) => `${n} duplicate${n === 1 ? "" : "s"} removed`,
    truncated: `Max ${MAX_EMAILS} — the rest were dropped`,
    emptyError: "Paste at least one email address first.",
    rateLimited: "Too many checks — please wait a bit and try again.",
    failed: "Check failed — check your connection and try again.",
    summaryTitle: "Results",
    emptyTitle: "Nothing checked yet",
    emptyBody: "Paste emails on the left and tap “Check emails” — results will appear here.",
    searchPlaceholder: "Search by email…",
    noMatch: "No result for that email.",
    copyValid: "Copy valid",
    copyInvalid: "Copy invalid",
    download: "Download .txt",
    statuses: {
      ok: "✅ Valid format · MX found",
      invalid_format: "⚠ Invalid format",
      no_mx: "❌ No MX — mail will bounce",
      disposable: "⚠ Disposable domain",
      mx_unknown: "⚠ MX could not be checked",
    } satisfies Record<EmailCheckStatus, string>,
    gmailNote: "Gmail domain",
    roleNote: "Role address",
    mxLabel: "Mail server",
    summaryLabels: {
      total: "Total",
      ok: "Valid",
      invalidFormat: "Bad format",
      noMx: "No MX",
      disposable: "Disposable",
      mxUnknown: "Unchecked",
      gmail: "Gmail",
      role: "Role",
    },
    howTitle: "How to use",
    howSteps: [
      {
        title: "1. Paste emails",
        body: "One address per line, up to 300 at a time. Comma-separated lists work too, and duplicates are removed automatically.",
      },
      {
        title: "2. Tap “Check emails”",
        body: "Each address's format is validated, then we look up whether its domain publishes mail server (MX) records. Disposable domains are flagged.",
      },
      {
        title: "3. Copy or download the list",
        body: "Copy the valid and invalid lists separately, or download the full report as a .txt file.",
      },
    ],
    faqTitle: "Frequently asked questions",
    faqs: [
      {
        q: "Why can't you tell if a Gmail account is disabled or needs verification?",
        a: "Google does not reveal any account's state (active, disabled, or verification required) to outsiders — there is no public way to know. “Gmail checker” sites that show disabled/verify labels probe Google's recovery/login pages indirectly; that is often wrong and Google blocks it. We do not do that, and we do not show fake labels. If it is your account, logging in shows the real state.",
      },
      {
        q: "Does “Valid format · MX found” mean the account really exists?",
        a: "No. It only means the address is well-formed and its domain has a mail server (MX records). Whether a mailbox with that exact name exists is something only that provider knows.",
      },
      {
        q: "What does “No MX” mean?",
        a: "That domain declares no server to receive mail — sending to that address will bounce. Check for a typo in the domain, or whether the domain still exists.",
      },
      {
        q: "Why flag disposable domains?",
        a: "Disposable (temporary) inboxes disappear within minutes or hours. Signing up with one means password resets and important mail are lost later, so many sites block them.",
      },
      {
        q: "Are my emails stored?",
        a: "No. Emails are sent to the server only for that one check (to look up the domain's MX), then discarded. Nothing is kept in a database or logs.",
      },
      {
        q: "How many emails can I check at once?",
        a: "Up to 300 per check. Split larger lists into batches.",
      },
    ],
    disclaimer:
      "XolveMail is not affiliated with Google/Gmail. Only check email lists you own or are authorized to verify.",
  },
} as const;

const EXAMPLE =
  "rahim.uddin@gmail.com\ninfo@xolvekart.com\ntest@mailinator.com\nsupport@company.com.bd\nbad-format@\nuser@nonexistent-domain-xyz123.com";

function chipStyle(status: EmailCheckStatus): React.CSSProperties {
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

export default function GmailCheckerTool() {
  const { lang, dark, setLang, setDark } = usePrefs();
  const [input, setInput] = useState("");
  const [results, setResults] = useState<EmailCheckResult[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const t = STRINGS[lang];
  const c = COPY[lang];

  const parsed = useMemo(() => parseBulkEmails(input), [input]);
  const summary = useMemo(
    () => (results ? summarize(results) : null),
    [results],
  );
  const visible = useMemo(
    () => (results ? filterResults(results, query) : []),
    [results, query],
  );

  async function runCheck() {
    if (parsed.emails.length === 0) {
      setError(c.emptyError);
      textareaRef.current?.focus();
      return;
    }
    setChecking(true);
    setError("");
    setQuery("");
    try {
      const res = await fetch("/api/email-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails: parsed.emails }),
      });
      const data = (await res.json().catch(() => null)) as {
        results?: EmailCheckResult[];
        error?: string;
      } | null;
      if (res.status === 429) {
        setError(c.rateLimited);
        return;
      }
      if (!res.ok || !data?.results) {
        setError(c.failed);
        return;
      }
      setResults(data.results);
    } catch {
      setError(c.failed);
    } finally {
      setChecking(false);
    }
  }

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* clipboard unavailable */
      }
      ta.remove();
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1600);
  }

  function downloadReport() {
    if (!results) return;
    const blob = new Blob([resultsToText(results)], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "xolvemail-email-check.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  const summaryChips = summary
    ? [
        { label: c.summaryLabels.total, value: summary.total },
        { label: c.summaryLabels.ok, value: summary.ok },
        { label: c.summaryLabels.invalidFormat, value: summary.invalidFormat },
        { label: c.summaryLabels.noMx, value: summary.noMx },
        { label: c.summaryLabels.disposable, value: summary.disposable },
        ...(summary.mxUnknown > 0
          ? [{ label: c.summaryLabels.mxUnknown, value: summary.mxUnknown }]
          : []),
        { label: c.summaryLabels.gmail, value: summary.gmail },
        { label: c.summaryLabels.role, value: summary.role },
      ]
    : [];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-14 lg:max-w-6xl lg:px-6">
      <header className="xm-header -mx-4 mb-5 px-4 lg:-mx-6 lg:px-6">
        <div className="mx-auto flex h-[62px] max-w-3xl items-center justify-between gap-3 lg:max-w-6xl">
          <Link href="/" className="flex items-center gap-3">
            <span className="xm-mono text-lg font-bold" style={{ color: "var(--xm-primary)" }} aria-hidden>
              &gt;
            </span>
            <span>
              <span className="xm-mono block text-lg font-bold leading-tight">
                Xolve<span style={{ color: "var(--xm-primary)" }}>Mail</span>{" "}
                <span className="xm-cursor-blink" aria-hidden />
              </span>
              <span className="block text-xs sm:text-sm" style={{ color: "var(--xm-muted)" }}>
                {t.tagline}
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "bn" ? "en" : "bn")}
              className="xm-sm-btn xm-mono"
              aria-label={t.language}
            >
              {lang === "bn" ? "EN" : "বাং"}
            </button>
            <button
              type="button"
              onClick={() => setDark(!dark)}
              className="xm-sm-btn xm-mono"
              aria-label={t.theme}
            >
              {dark ? "☀" : "☾"}
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-sm font-bold" style={{ color: "var(--xm-primary)" }}>
          {t.backHome}
        </Link>
        <ToolNav current="/gmail-checker" />
      </div>

      <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div className="lg:max-w-2xl">
          <div className="mt-3">
            <span className="xm-chip inline-block px-3 py-1 text-xs">{c.badge}</span>
          </div>
          <h1 className="mb-2 mt-3 text-2xl font-extrabold sm:text-3xl lg:text-4xl">{c.title}</h1>
          <p className="mb-4 text-sm leading-relaxed sm:text-base lg:mb-0" style={{ color: "var(--xm-muted)" }}>
            {c.intro}
          </p>
        </div>
      </div>

      <section
        className="mb-6 rounded-2xl p-4 sm:p-5 lg:mb-5 lg:flex lg:items-baseline lg:gap-3 lg:px-5 lg:py-3.5"
        style={{ background: "var(--xm-warn-bg)", border: "1px solid var(--xm-border)" }}
      >
        <h2 className="shrink-0 text-sm font-extrabold" style={{ color: "var(--xm-warn-ink)" }}>
          ⚠ {c.honestTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed lg:mt-0" style={{ color: "var(--xm-muted)" }}>
          {c.honestBody}
        </p>
      </section>

      <div className="lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-5">
      <section className="xm-card overflow-hidden">
        <div className="xm-console-bar">
          <span className="xm-dot xm-dot-r" aria-hidden />
          <span className="xm-dot xm-dot-y" aria-hidden />
          <span className="xm-dot xm-dot-g" aria-hidden />
          <span className="ml-1">gmail-checker — format + mx check</span>
          <span className="ml-auto xm-mono text-xs">
            {parsed.emails.length}/{MAX_EMAILS}
          </span>
        </div>
        <div className="p-4 sm:p-5">
          <label htmlFor="gmail-checker-input" className="mb-2 block text-sm font-bold">
            {c.pasteLabel}
          </label>
          <textarea
            id="gmail-checker-input"
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={c.placeholder}
            rows={6}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="xm-input xm-mono w-full resize-y p-3 text-[13px] leading-relaxed lg:h-[340px]"
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: "var(--xm-muted)" }}>
            <span>{c.countLine(parsed.emails.length)}</span>
            {parsed.duplicates > 0 && <span>· {c.duplicates(parsed.duplicates)}</span>}
            {parsed.truncated && (
              <span style={{ color: "var(--xm-danger)" }}>· {c.truncated}</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={runCheck}
              disabled={checking}
              className="xm-btn-primary px-5 py-2.5 text-sm disabled:opacity-60"
            >
              {checking ? c.checking : `⚡ ${c.check}`}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const clip = await navigator.clipboard.readText();
                  if (clip) setInput(clip);
                } catch {
                  textareaRef.current?.focus();
                }
              }}
              className="xm-sm-btn"
            >
              {t.paste}
            </button>
            <button
              type="button"
              onClick={() => {
                setInput("");
                setResults(null);
                setError("");
                setQuery("");
                textareaRef.current?.focus();
              }}
              className="xm-sm-btn"
            >
              {t.clear}
            </button>
            <span className="text-xs" style={{ color: "var(--xm-muted)" }}>
              {c.exampleLabel}
            </span>
            <button
              type="button"
              className="xm-chip px-2.5 py-1 text-[11px]"
              onClick={() => setInput(EXAMPLE)}
            >
              example.txt
            </button>
          </div>

        </div>
      </section>

      <aside className="xm-side-panel lg:sticky lg:top-[78px]" aria-label={c.summaryTitle}>
          <div aria-live="polite">
            {!results && !error && (
              <div className="hidden lg:block">
                <p className="xm-mono text-3xl" style={{ color: "var(--xm-primary)" }} aria-hidden>
                  ◎
                </p>
                <h2 className="mt-2 text-base font-extrabold">{c.emptyTitle}</h2>
                <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                  {c.emptyBody}
                </p>
              </div>
            )}
            {error && (
              <div
                className="xm-appear mt-4 rounded-2xl p-4 text-sm leading-relaxed"
                style={{
                  background: "var(--xm-danger-bg)",
                  border: "1px solid var(--xm-border)",
                  color: "var(--xm-danger)",
                }}
                role="alert"
              >
                {error}
              </div>
            )}

            {results && summary && (
              <div className="xm-appear mt-5 lg:mt-0">
                <h2 className="text-base font-extrabold">{c.summaryTitle}</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {summaryChips.map((chip) => (
                    <span key={chip.label} className="xm-chip px-2.5 py-1 text-xs">
                      {chip.label}: <strong>{chip.value}</strong>
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="xm-sm-btn"
                    disabled={validEmails(results).length === 0}
                    onClick={() => copyText(validEmails(results).join("\n"), "valid")}
                  >
                    {copiedKey === "valid" ? `✓ ${t.copied}` : `⧉ ${c.copyValid} (${validEmails(results).length})`}
                  </button>
                  <button
                    type="button"
                    className="xm-sm-btn"
                    disabled={invalidEmails(results).length === 0}
                    onClick={() => copyText(invalidEmails(results).join("\n"), "invalid")}
                  >
                    {copiedKey === "invalid" ? `✓ ${t.copied}` : `⧉ ${c.copyInvalid} (${invalidEmails(results).length})`}
                  </button>
                  <button type="button" className="xm-sm-btn" onClick={downloadReport}>
                    ⬇ {c.download}
                  </button>
                </div>

                {results.length > 1 && (
                  <div className="relative mt-3">
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={c.searchPlaceholder}
                      aria-label={c.searchPlaceholder}
                      className="xm-input w-full px-3.5 py-2.5 pr-16 text-sm"
                    />
                    <span
                      className="xm-mono pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs"
                      style={{ color: "var(--xm-muted)" }}
                    >
                      {visible.length}/{results.length}
                    </span>
                  </div>
                )}

                {visible.length === 0 ? (
                  <p className="mt-3 text-sm" style={{ color: "var(--xm-muted)" }}>
                    {c.noMatch}
                  </p>
                ) : (
                  <ul className="xm-scroll-list mt-3 space-y-2 lg:max-h-[540px] lg:overflow-y-auto lg:pr-1">
                    {visible.map((r) => (
                      <li
                        key={r.email.toLowerCase()}
                        className="rounded-xl px-3.5 py-2.5"
                        style={{ border: "1px solid var(--xm-border)", background: "var(--xm-surface)" }}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="xm-mono min-w-0 flex-1 break-all text-[13px] font-semibold">
                            {r.email}
                          </span>
                          <span
                            className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
                            style={chipStyle(r.status)}
                          >
                            {c.statuses[r.status]}
                          </span>
                        </div>
                        {(r.isGmail || r.isRole || r.mxHosts.length > 0) && (
                          <p className="mt-1 flex flex-wrap gap-x-2 text-[11px]" style={{ color: "var(--xm-muted)" }}>
                            {r.isGmail && <span>· {c.gmailNote}</span>}
                            {r.isRole && <span>· {c.roleNote}</span>}
                            {r.mxHosts.length > 0 && (
                              <span className="xm-mono break-all">
                                · {c.mxLabel}: {r.mxHosts[0]}
                              </span>
                            )}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
      </aside>
      </div>

      <section className="mt-8 lg:mt-12">
        <h2 className="mb-3 text-xl font-extrabold">{c.howTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {c.howSteps.map((step) => (
            <article key={step.title} className="xm-card xm-info p-4 sm:p-5">
              <h3 className="mb-1.5 text-base font-extrabold">{step.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                {step.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-xl font-extrabold">{c.faqTitle}</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {c.faqs.map((faq) => (
            <article key={faq.q} className="xm-card xm-info p-4 sm:p-5">
              <h3 className="mb-1.5 text-base font-extrabold">{faq.q}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                {faq.a}
              </p>
            </article>
          ))}
        </div>
      </section>

      <footer className="mt-10 border-t pt-5 text-center" style={{ borderColor: "var(--xm-border)" }}>
        <nav className="mb-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold" aria-label="Footer">
          <Link href="/">Outlook Code</Link>
          <Link href="/gmail-checker">Gmail Checker</Link>
          <Link href="/temp-mail">Temp Mail</Link>
          <Link href="/2fa">2FA Generator</Link>
          <Link href="/fb-uid">FB UID</Link>
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/terms">{t.terms}</Link>
        </nav>
        <p className="text-sm font-bold">
          XolveMail — A{" "}
          <a href="https://xolvekart.netlify.app" target="_blank" rel="noopener noreferrer" style={{ color: "var(--xm-primary)" }}>
            XolveKart
          </a>{" "}
          Tool
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
          © {new Date().getFullYear()} XolveMail · {c.disclaimer}
        </p>
      </footer>
    </main>
  );
}
