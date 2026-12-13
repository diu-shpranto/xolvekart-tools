"use client";

import { useMemo, useRef, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { parseBulkDomains } from "@/lib/text-tools";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import {
  StatChips,
  ToolCard,
  downloadText,
  monoTextareaClass,
  useCopy,
} from "@/components/tool-shared";

interface MxRecord {
  host: string;
  priority: number;
}
interface MxResult {
  input: string;
  domain: string;
  status: "ok" | "no_mx" | "invalid" | "unknown";
  records: MxRecord[];
}

const MAX_DOMAINS = 50;
const EXAMPLE = "gmail.com\noutlook.com\nshop.com.bd\nnonexistent-domain-xyz123.com";

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · একসাথে ৫০টা domain",
    title: "MX Record Checker",
    intro:
      "Domain দিন — ওই domain-এ mail গ্রহণ করার server (MX record) আছে কিনা, থাকলে কোন server আর priority কত, তা দেখানো হবে। Email address বা website link দিলেও domain বের করে নেওয়া হবে।",
    note: "MX থাকা মানে domain-টা mail নিতে পারে — ওই নামে mailbox সত্যিই আছে কিনা তা এখান থেকে জানা যায় না।",
    pasteLabel: "Domain গুলো paste করুন (এক লাইনে একটা)",
    placeholder: "gmail.com\ncompany.com.bd\nuser@shop.com",
    check: "MX check করুন",
    checking: "Check হচ্ছে…",
    example: "উদাহরণ",
    emptyError: "আগে অন্তত একটা সঠিক domain দিন।",
    rateLimited: "অনেকবার check করা হয়েছে — একটু পরে আবার চেষ্টা করুন।",
    failed: "Check করা যায়নি — internet connection দেখে আবার চেষ্টা করুন।",
    resultTitle: "ফলাফল",
    empty: "এখনো check করা হয়নি। Domain দিয়ে “MX check করুন” চাপুন।",
    invalidNote: (list: string) => `ভুল format বলে বাদ: ${list}`,
    truncated: `সর্বোচ্চ ${MAX_DOMAINS}টা domain — বাকিগুলো বাদ গেছে`,
    priority: "Priority",
    mailServer: "Mail server",
    copyReport: "Report copy",
    statuses: {
      ok: "✅ MX আছে",
      no_mx: "❌ MX নেই — mail যাবে না",
      invalid: "⚠ ভুল format",
      unknown: "⚠ যাচাই করা যায়নি",
    } satisfies Record<MxResult["status"], string>,
    summary: { total: "মোট", ok: "MX আছে", noMx: "MX নেই", unknown: "যাচাই হয়নি" },
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. Domain paste করুন", body: "এক লাইনে একটা করে সর্বোচ্চ ৫০টা domain। Email বা https:// link দিলেও চলবে।" },
      { title: "২. “MX check করুন” চাপুন", body: "প্রতিটা domain-এর DNS থেকে mail server record খুঁজে আনা হবে।" },
      { title: "৩. Priority দেখুন", body: "সবচেয়ে কম priority-র server-এ আগে mail যায়। MX না থাকলে ওই domain-এ mail পৌঁছাবে না।" },
    ],
    faqs: [
      { q: "MX record কী?", a: "MX (Mail Exchange) record হলো domain-এর DNS-এ ঘোষণা করা mail server-এর ঠিকানা। কোনো domain-এ mail পাঠালে পাঠানো server এই record দেখেই বুঝে কোথায় mail পৌঁছে দিতে হবে।" },
      { q: "MX নেই মানে কী?", a: "ওই domain-এ mail গ্রহণ করার কোনো server ঘোষণা করা নেই — ওই ঠিকানায় mail পাঠালে ফেরত আসবে (bounce)। Domain ভুল লেখা হয়েছে কিনা দেখুন।" },
      { q: "Priority সংখ্যা কী বোঝায়?", a: "কম সংখ্যা মানে আগে চেষ্টা করা হবে। প্রধান server ব্যস্ত/বন্ধ থাকলে পরের priority-র server-এ mail যায় — এটা backup ব্যবস্থা।" },
      { q: "“যাচাই করা যায়নি” কখন আসে?", a: "DNS lookup ব্যর্থ হলে বা সময় পেরিয়ে গেলে। এটা MX নেই বলে নয় — একটু পরে আবার চেষ্টা করুন।" },
    ],
    disclaimer: "শুধু নিজের বা অনুমতিপ্রাপ্ত domain যাচাইয়ে ব্যবহার করুন।",
  },
  en: {
    badge: "Free · No login · Up to 50 domains at once",
    title: "MX Record Checker",
    intro:
      "Enter a domain to see whether it publishes mail server (MX) records, which servers they are, and their priorities. Email addresses and website links work too — the domain is extracted for you.",
    note: "Having MX records means the domain can receive mail — it does not prove a mailbox with a given name exists.",
    pasteLabel: "Paste domains (one per line)",
    placeholder: "gmail.com\ncompany.com.bd\nuser@shop.com",
    check: "Check MX records",
    checking: "Checking…",
    example: "Example",
    emptyError: "Enter at least one valid domain first.",
    rateLimited: "Too many checks — please wait a bit and try again.",
    failed: "Check failed — check your connection and try again.",
    resultTitle: "Results",
    empty: "Nothing checked yet. Enter domains and tap “Check MX records”.",
    invalidNote: (list: string) => `Skipped as invalid: ${list}`,
    truncated: `Max ${MAX_DOMAINS} domains — the rest were dropped`,
    priority: "Priority",
    mailServer: "Mail server",
    copyReport: "Copy report",
    statuses: {
      ok: "✅ MX found",
      no_mx: "❌ No MX — mail will bounce",
      invalid: "⚠ Invalid format",
      unknown: "⚠ Could not check",
    } satisfies Record<MxResult["status"], string>,
    summary: { total: "Total", ok: "MX found", noMx: "No MX", unknown: "Unchecked" },
    howTitle: "How to use",
    how: [
      { title: "1. Paste domains", body: "One per line, up to 50. Email addresses and https:// links are fine too." },
      { title: "2. Tap “Check MX records”", body: "Each domain's DNS is queried for its published mail servers." },
      { title: "3. Read the priorities", body: "Mail goes to the lowest priority number first. With no MX, mail to that domain cannot be delivered." },
    ],
    faqs: [
      { q: "What is an MX record?", a: "An MX (Mail Exchange) record is the mail server address a domain publishes in DNS. Sending servers read it to know where to deliver mail for that domain." },
      { q: "What does “no MX” mean?", a: "The domain publishes no mail server, so mail sent there will bounce. Check whether the domain is typed correctly." },
      { q: "What does the priority number mean?", a: "Lower is tried first. If the main server is busy or down, mail falls back to the next priority — it is a backup system." },
      { q: "When does “could not check” appear?", a: "When the DNS lookup itself fails or times out. That is not the same as having no MX — try again in a moment." },
    ],
    disclaimer: "Only check domains you own or are authorized to verify.",
  },
} as const;

function statusStyle(status: MxResult["status"]): React.CSSProperties {
  switch (status) {
    case "ok":
      return { background: "var(--xm-soft)", color: "var(--xm-primary)" };
    case "no_mx":
    case "invalid":
      return { background: "var(--xm-danger-bg)", color: "var(--xm-danger)" };
    default:
      return { background: "var(--xm-warn-bg)", color: "var(--xm-warn-ink)" };
  }
}

function reportText(results: MxResult[]): string {
  const lines = results.map((r) => {
    if (r.status !== "ok") return `${r.domain || r.input}\t${r.status.toUpperCase()}`;
    const hosts = r.records.map((rec) => `${rec.priority} ${rec.host}`).join(", ");
    return `${r.domain}\tMX: ${hosts}`;
  });
  return ["CodeByXolve MX Checker — DNS mail server records", "", ...lines, ""].join("\n");
}

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("");
  const [results, setResults] = useState<MxResult[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { copiedKey, copy } = useCopy();

  const parsed = useMemo(
    () => parseBulkDomains(input, MAX_DOMAINS),
    [input],
  );

  async function runCheck() {
    if (parsed.domains.length === 0) {
      setError(c.emptyError);
      textareaRef.current?.focus();
      return;
    }
    setChecking(true);
    setError("");
    try {
      const res = await fetch("/api/mx-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domains: parsed.domains }),
      });
      const data = (await res.json().catch(() => null)) as {
        results?: MxResult[];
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

  const summary = results
    ? [
        { label: c.summary.total, value: results.length },
        { label: c.summary.ok, value: results.filter((r) => r.status === "ok").length },
        {
          label: c.summary.noMx,
          value: results.filter((r) => r.status === "no_mx").length,
          danger: true,
        },
        ...(results.some((r) => r.status === "unknown")
          ? [
              {
                label: c.summary.unknown,
                value: results.filter((r) => r.status === "unknown").length,
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="mx-checker — domain lookup" counter={`${parsed.domains.length}/${MAX_DOMAINS}`}>
        <label htmlFor="mx-input" className="mb-2 block text-sm font-bold">
          {c.pasteLabel}
        </label>
        <textarea
          id="mx-input"
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={7}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className={`${monoTextareaClass} lg:h-[240px]`}
        />
        {parsed.invalid.length > 0 && (
          <p className="mt-2 text-xs" style={{ color: "var(--xm-danger)" }}>
            {c.invalidNote(parsed.invalid.join(", "))}
          </p>
        )}
        {parsed.truncated && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--xm-danger)" }}>
            {c.truncated}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void runCheck()}
            disabled={checking}
            className="xm-btn-primary px-5 py-2.5 text-sm disabled:opacity-60"
          >
            {checking ? c.checking : `⚡ ${c.check}`}
          </button>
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
        {error && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--xm-danger)" }} role="alert">
            {error}
          </p>
        )}
      </ToolCard>

      <ToolCard title="mx records — dns result" counter={results ? `${results.length}` : "—"}>
        <h2 className="mb-2 text-sm font-bold">{c.resultTitle}</h2>
        {results === null ? (
          <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
            {c.empty}
          </p>
        ) : (
          <>
            <StatChips items={summary} />
            <ul className="xm-scroll-list mt-3 max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {results.map((r) => (
                <li
                  key={r.domain || r.input}
                  className="rounded-xl px-3 py-2.5"
                  style={{ background: "var(--xm-surface2)" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="xm-mono min-w-0 truncate text-[13px] font-bold">
                      {r.domain || r.input}
                    </span>
                    <span
                      className="flex-none rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={statusStyle(r.status)}
                    >
                      {c.statuses[r.status]}
                    </span>
                  </div>
                  {r.records.length > 0 && (
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr style={{ color: "var(--xm-muted)" }}>
                            <th className="py-1 pr-3 font-semibold">{c.priority}</th>
                            <th className="py-1 font-semibold">{c.mailServer}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.records.map((rec) => (
                            <tr key={`${rec.priority}-${rec.host}`}>
                              <td className="xm-mono py-1 pr-3 font-bold">{rec.priority}</td>
                              <td className="xm-mono break-all py-1">{rec.host}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copy(reportText(results), "report")}
                className="xm-btn-primary px-4 py-2 text-sm"
              >
                {copiedKey === "report" ? `✓ ${t.copied}` : `⧉ ${c.copyReport}`}
              </button>
              <button
                type="button"
                onClick={() => downloadText("codebyxolve-mx-check.txt", reportText(results))}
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

export default function MxCheckerTool() {
  return (
    <ToolShell current="/mx-checker" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
