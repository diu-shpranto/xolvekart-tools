"use client";

import { useMemo, useState } from "react";
import {
  filterResults,
  groupResults,
  groupToCsv,
  summarize,
  type EmailCheckResult,
  type ResultGroup,
  type ResultGroupKey,
} from "@/lib/email-check";
import type { Lang } from "@/lib/i18n";

const COPY = {
  bn: {
    total: "মোট",
    valid: "সঠিক",
    invalid: "ভুল",
    disposable: "Disposable",
    searchPlaceholder: "Email দিয়ে খুঁজুন…",
    noMatch: "এই email-এর কোনো result নেই।",
    copyAll: "সব copy করুন",
    copied: "Copy হয়েছে",
    roleNote: "role",
    groups: {
      valid: "Valid Emails",
      invalid: "Invalid Emails",
      disposable: "Disposable Emails",
      unknown: "Unknown Emails",
      live: "Live Emails",
      verify: "Verify Emails",
      disabled: "Disabled Emails",
      unregistered: "Unregistered Emails",
    } satisfies Record<ResultGroupKey, string>,
    groupNotes: {
      valid: "Format ঠিক · mail server (MX) আছে",
      invalid: "Format ভুল অথবা mail server নেই",
      disposable: "অস্থায়ী (throwaway) domain",
      unknown: "Mail server যাচাই করা যায়নি",
      live: "Account চালু আছে",
      verify: "Verification লাগতে পারে",
      disabled: "Account disabled",
      unregistered: "এই নামে Gmail account নেই",
    } satisfies Record<ResultGroupKey, string>,
  },
  en: {
    total: "Total",
    valid: "Valid",
    invalid: "Invalid",
    disposable: "Disposable",
    searchPlaceholder: "Search by email…",
    noMatch: "No result for that email.",
    copyAll: "Copy All",
    copied: "Copied",
    roleNote: "role",
    groups: {
      valid: "Valid Emails",
      invalid: "Invalid Emails",
      disposable: "Disposable Emails",
      unknown: "Unknown Emails",
      live: "Live Emails",
      verify: "Verify Emails",
      disabled: "Disabled Emails",
      unregistered: "Unregistered Emails",
    } satisfies Record<ResultGroupKey, string>,
    groupNotes: {
      valid: "Valid format · mail server (MX) found",
      invalid: "Bad format or no mail server",
      disposable: "Temporary (throwaway) domain",
      unknown: "Mail server could not be checked",
      live: "Account is active",
      verify: "Verification may be required",
      disabled: "Account is disabled",
      unregistered: "No Gmail account with this name",
    } satisfies Record<ResultGroupKey, string>,
  },
} as const;

const GROUP_STYLE: Record<
  ResultGroupKey,
  { icon: string; tile: string; pillBg: string; pillInk: string }
> = {
  valid: { icon: "✓", tile: "#159765", pillBg: "var(--xm-soft)", pillInk: "var(--xm-primary)" },
  live: { icon: "♥", tile: "#159765", pillBg: "var(--xm-soft)", pillInk: "var(--xm-primary)" },
  invalid: { icon: "✕", tile: "#c23a2b", pillBg: "var(--xm-danger-bg)", pillInk: "var(--xm-danger)" },
  disabled: { icon: "✕", tile: "#c23a2b", pillBg: "var(--xm-danger-bg)", pillInk: "var(--xm-danger)" },
  disposable: { icon: "⚠", tile: "#d99a16", pillBg: "var(--xm-warn-bg)", pillInk: "var(--xm-warn-ink)" },
  verify: { icon: "⚠", tile: "#d99a16", pillBg: "var(--xm-warn-bg)", pillInk: "var(--xm-warn-ink)" },
  unregistered: { icon: "∅", tile: "#7a8a80", pillBg: "var(--xm-surface2)", pillInk: "var(--xm-muted)" },
  unknown: { icon: "?", tile: "#7a8a80", pillBg: "var(--xm-surface2)", pillInk: "var(--xm-muted)" },
};

function download(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function copyToClipboard(text: string) {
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
}

function GroupCard({
  group,
  lang,
  copiedKey,
  onCopy,
}: {
  group: ResultGroup;
  lang: Lang;
  copiedKey: string;
  onCopy: (text: string, key: string) => void;
}) {
  const c = COPY[lang];
  const style = GROUP_STYLE[group.key];
  const emails = group.results.map((r) => r.email);
  return (
    <section className="xm-card p-4 sm:p-5" aria-label={c.groups[group.key]}>
      <div className="flex items-center gap-3">
        <span
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white"
          style={{ background: style.tile }}
          aria-hidden
        >
          {style.icon}
          <span
            className="xm-mono absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-extrabold text-white"
            style={{ background: "var(--xm-primary-dark)", border: "2px solid var(--xm-card)" }}
          >
            {group.results.length}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-extrabold sm:text-lg">
            {c.groups[group.key]}
          </span>
          <span className="block truncate text-xs" style={{ color: "var(--xm-muted)" }}>
            {c.groupNotes[group.key]}
          </span>
        </span>
        <span
          className="xm-mono shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold"
          style={{ background: style.pillBg, color: style.pillInk }}
        >
          {group.results.length}
        </span>
      </div>

      <div
        className="xm-mono mt-3 max-h-44 select-text overflow-y-auto rounded-xl px-3.5 py-2.5 text-[13px] leading-6 lg:max-h-52"
        style={{ background: "var(--xm-bg)", border: "1px solid var(--xm-border)" }}
        tabIndex={0}
      >
        {group.results.map((r) => (
          <div key={r.email.toLowerCase()} className="break-all">
            {r.email}
            {(r.provider !== "other" || r.isRole) && (
              <span className="text-[11px]" style={{ color: "var(--xm-muted)" }}>
                {"  "}
                {r.provider !== "other" ? r.provider : ""}
                {r.provider !== "other" && r.isRole ? " · " : ""}
                {r.isRole ? c.roleNote : ""}
              </span>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        className="xm-btn-primary mt-3 w-full py-2.5 text-sm"
        onClick={() => onCopy(emails.join("\n"), group.key)}
      >
        {copiedKey === group.key
          ? `✓ ${c.copied}`
          : `⧉ ${c.copyAll} ${c.groups[group.key]} (${emails.length})`}
      </button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="xm-sm-btn py-2"
          onClick={() =>
            download(
              `codebyxolve-${group.key}-emails.txt`,
              emails.join("\n") + "\n",
              "text/plain;charset=utf-8",
            )
          }
        >
          ⬇ TXT
        </button>
        <button
          type="button"
          className="xm-sm-btn py-2"
          onClick={() =>
            download(
              `codebyxolve-${group.key}-emails.csv`,
              groupToCsv(group),
              "text/csv;charset=utf-8",
            )
          }
        >
          ⬇ Excel (.csv)
        </button>
      </div>
    </section>
  );
}

export default function GroupedResults({
  results,
  lang,
}: {
  results: EmailCheckResult[];
  lang: Lang;
}) {
  const c = COPY[lang];
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const summary = useMemo(() => summarize(results), [results]);
  const groups = useMemo(
    () => groupResults(filterResults(results, query)),
    [results, query],
  );

  async function onCopy(text: string, key: string) {
    await copyToClipboard(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1600);
  }

  return (
    <div>
      <p className="text-sm font-bold" role="status">
        {c.total} {summary.total} ·{" "}
        <span style={{ color: "var(--xm-primary)" }}>
          {c.valid} {summary.ok + summary.account.live}
        </span>{" "}
        ·{" "}
        <span style={{ color: "var(--xm-danger)" }}>
          {c.invalid} {summary.invalidFormat + summary.noMx + summary.account.disabled}
        </span>
        {summary.disposable > 0 && (
          <>
            {" "}·{" "}
            <span style={{ color: "var(--xm-warn-ink)" }}>
              {c.disposable} {summary.disposable}
            </span>
          </>
        )}
      </p>

      {results.length > 1 && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={c.searchPlaceholder}
          aria-label={c.searchPlaceholder}
          className="xm-input mt-3 w-full px-3.5 py-2.5 text-sm"
        />
      )}

      {groups.length === 0 ? (
        <p className="mt-3 text-sm" style={{ color: "var(--xm-muted)" }}>
          {c.noMatch}
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {groups.map((group) => (
            <GroupCard
              key={group.key}
              group={group}
              lang={lang}
              copiedKey={copiedKey}
              onCopy={onCopy}
            />
          ))}
        </div>
      )}
    </div>
  );
}
