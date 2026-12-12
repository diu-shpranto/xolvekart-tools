"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { STRINGS, type Lang } from "@/lib/i18n";
import { usePrefs } from "@/lib/use-prefs";
import { buildFetchPayload, maskEmail, parseCredentialLines, type ParsedAccount } from "@/lib/parser";
import { sortResultEntries } from "@/lib/result-sort";
import { filterResultEntries } from "@/lib/result-filter";
import { filterMessages } from "@/lib/mail-search";
import {
  SAVED_ACCOUNTS_KEY,
  mergeSavedAccounts,
  parseSavedAccounts,
  savedAccountLine,
  type SavedAccount,
} from "@/lib/saved-accounts";
import type { FetchResult, FetchStatus, MailboxMessage } from "@/lib/types";

type Tab = "home" | "history" | "accounts" | "settings";
type EntryStatus = FetchStatus | "queued" | "running" | "cancelled";

interface Entry {
  account: ParsedAccount;
  status: EntryStatus;
  result?: FetchResult;
  waitingUntil?: number;
}

interface HistoryItem {
  at: number;
  emailMasked: string;
  status: string;
  senderDomain?: string;
}

const HISTORY_KEY = "xolvemail_history_v1";

const ACCOUNTS_COPY = {
  bn: {
    title: "Saved অ্যাকাউন্ট",
    warning:
      "⚠ Saved line শুধু এই device/browser-এই থাকে (localStorage) — server-এ কখনো পাঠানো হয় না, শুধু কোড নেওয়ার সময় token ব্যবহার হয়। Device-এ access থাকলে যে কেউ এগুলো দেখতে পারে, তাই shared device-এ save করবেন না।",
    addLabel: "Account line paste করে save করুন",
    placeholder: "email|password|token|client_id\nemail|token|client_id",
    save: "Save করুন",
    savedMsg: (n: number) => `✓ ${n}টা অ্যাকাউন্ট save হয়েছে`,
    invalidMsg: "কোনো সঠিক account line পাওয়া যায়নি — format দেখে আবার দিন।",
    emptyTitle: "এখনো কোনো অ্যাকাউন্ট save করা নেই",
    emptyBody: "উপরে account line paste করে Save করুন — পরেরবার এক tap-এই হোমে নিয়ে কোড নিতে পারবেন, বারবার paste লাগবে না।",
    use: "▶ ব্যবহার করুন",
    useAll: "সবগুলো হোমে নিন",
    remove: "মুছুন",
    clearAll: "সব মুছে ফেলুন",
    count: (n: number) => `${n}টা saved অ্যাকাউন্ট`,
  },
  en: {
    title: "Saved accounts",
    warning:
      "⚠ Saved lines stay only on this device/browser (localStorage) — never sent to the server; the token is used only when you fetch a code. Anyone with access to this device can see them, so do not save on a shared device.",
    addLabel: "Paste account lines to save",
    placeholder: "email|password|token|client_id\nemail|token|client_id",
    save: "Save accounts",
    savedMsg: (n: number) => `✓ ${n} account${n === 1 ? "" : "s"} saved`,
    invalidMsg: "No valid account line found — check the format and try again.",
    emptyTitle: "No saved accounts yet",
    emptyBody: "Paste account lines above and save them — next time one tap loads them on Home to fetch codes, no re-pasting.",
    use: "▶ Use",
    useAll: "Load all on Home",
    remove: "Delete",
    clearAll: "Clear all",
    count: (n: number) => `${n} saved account${n === 1 ? "" : "s"}`,
  },
} as const;
const CONCURRENCY = 4;

function timeAgo(iso: string | undefined, t: (typeof STRINGS)["bn"]): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return t.justNow;
  if (min < 60) return `${min} ${t.minutesAgo}`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} ${t.hoursAgo}`;
  return `${Math.floor(hours / 24)} ${t.daysAgo}`;
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

export default function Dashboard({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const { lang, dark, setLang, setDark } = usePrefs();
  const [tab, setTab] = useState<Tab>("home");
  const [text, setText] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [resultQuery, setResultQuery] = useState("");
  const [running, setRunning] = useState(false);
  const [waitForCode, setWaitForCode] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const [saveInput, setSaveInput] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [preview, setPreview] = useState<Entry | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [humanVerified, setHumanVerified] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [gutterHeights, setGutterHeights] = useState<number[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const prevRunningRef = useRef(false);
  const runEmailsRef = useRef<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);
  const t = STRINGS[lang];

  const parsed = useMemo(() => parseCredentialLines(text), [text]);
  const rawLines = useMemo(() => text.split("\n"), [text]);
  const lineCount = useMemo(() => rawLines.filter((l) => l.trim()).length, [rawLines]);
  const errorLineSet = useMemo(() => new Set(parsed.errors.map((e) => e.line)), [parsed.errors]);

  // Wrapped lines grow downward inside the box; measure each logical
  // line's wrapped height with a hidden mirror (same font + content
  // width) so gutter numbers stay aligned with their account line.
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const measure = () => {
      const cs = getComputedStyle(ta);
      const contentWidth =
        ta.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (contentWidth <= 0) return;
      const mirror = document.createElement("div");
      mirror.style.cssText = [
        "position:absolute",
        "visibility:hidden",
        "top:0",
        "left:-9999px",
        `width:${contentWidth}px`,
        `font-family:${cs.fontFamily}`,
        `font-size:${cs.fontSize}`,
        `line-height:${cs.lineHeight}`,
        "white-space:pre-wrap",
        "overflow-wrap:anywhere",
        "word-break:break-all",
      ].join(";");
      document.body.appendChild(mirror);
      const heights = rawLines.map((line) => {
        mirror.textContent = line.length > 0 ? line : " ";
        return Math.max(22, mirror.offsetHeight);
      });
      mirror.remove();
      setGutterHeights((prev) =>
        prev.length === heights.length && prev.every((h, i) => h === heights[i]) ? prev : heights,
      );
    };
    measure();
    // Keep gutter aligned when paste/fill scrolls the textarea internally
    // without firing a scroll event we can rely on.
    const syncGutter = () => {
      if (gutterRef.current) gutterRef.current.scrollTop = ta.scrollTop;
    };
    syncGutter();
    requestAnimationFrame(() => requestAnimationFrame(syncGutter));
    const ro = new ResizeObserver(measure);
    ro.observe(ta);
    return () => ro.disconnect();
  }, [rawLines, tab]);


  // After a fetch run completes with a code / mailbox, bring the result
  // (email + OTP + latest mail) into view under the sticky header so the
  // user never has to scroll hunting for it. Completion only — never on
  // typing or run start.
  useEffect(() => {
    const wasRunning = prevRunningRef.current;
    prevRunningRef.current = running;
    if (!wasRunning || running) return;
    const hasResult = entries.some(
      (e) =>
        runEmailsRef.current.has(e.account.email) &&
        (e.status === "success" || (e.status === "no_code" && (e.result?.messages?.length ?? 0) > 0)),
    );
    if (!hasResult) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      });
    });
  }, [running, entries]);

  useEffect(() => {
    setShareUrl(window.location.href);
  }, []);

  // Optional Cloudflare Turnstile (only when a site key is configured).
  useEffect(() => {
    if (!turnstileSiteKey) return;
    const renderWidget = () => {
      if (!turnstileRef.current || !window.turnstile) return;
      turnstileRef.current.innerHTML = "";
      window.turnstile.render(turnstileRef.current, {
        sitekey: turnstileSiteKey,
        callback: async (token: string) => {
          const res = await fetch("/api/human", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
          }).catch(() => null);
          if (res?.ok) setHumanVerified(true);
        },
        "expired-callback": () => setHumanVerified(false),
      });
    };
    if (window.turnstile) {
      renderWidget();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  }, [turnstileSiteKey]);

  // Load history once (lang/theme handled by usePrefs).
  useEffect(() => {
    try {
      const hist = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as HistoryItem[];
      if (Array.isArray(hist)) setHistory(hist.slice(0, 200));
    } catch {
      /* ignore corrupt local data */
    }
    setSavedAccounts(parseSavedAccounts(localStorage.getItem(SAVED_ACCOUNTS_KEY)));
  }, []);


  const pushHistory = useCallback((item: HistoryItem) => {
    setHistory((prev) => {
      const next = [item, ...prev].slice(0, 200);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const updateEntry = useCallback((email: string, patch: Partial<Entry>) => {
    setEntries((prev) => prev.map((e) => (e.account.email === email ? { ...e, ...patch } : e)));
  }, []);

  const fetchOne = useCallback(
    async (account: ParsedAccount, signal: AbortSignal): Promise<FetchResult> => {
      const res = await fetch("/api/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Explicit payload builder: legacy password never leaves the browser.
        body: JSON.stringify(buildFetchPayload(account)),
        signal,
      });
      const data = (await res.json().catch(() => ({}))) as FetchResult;
      if (!data.status) {
        return { status: res.status === 429 ? "rate_limited" : "graph_error", email: account.email };
      }
      return data;
    },
    [],
  );

  const runAccounts = useCallback(
    async (accounts: ParsedAccount[]) => {
      if (accounts.length === 0) return;
      const controller = new AbortController();
      abortRef.current = controller;
      runEmailsRef.current = new Set(accounts.map((a) => a.email));
      setRunning(true);
      setEntries((prev) => {
        const fresh = accounts.map<Entry>((account) => ({ account, status: "queued" }));
        const keep = prev.filter((e) => !accounts.some((a) => a.email === e.account.email));
        return [...fresh, ...keep];
      });

      const queue = [...accounts];
      const worker = async () => {
        while (queue.length > 0) {
          if (controller.signal.aborted) return;
          const account = queue.shift();
          if (!account) return;
          updateEntry(account.email, { status: "running", result: undefined, waitingUntil: undefined });
          try {
            let result = await fetchOne(account, controller.signal);
            // Wait-for-code polling: re-check every 15s, up to 2 minutes.
            if (waitForCode && result.status === "no_code") {
              const deadline = Date.now() + 2 * 60_000;
              updateEntry(account.email, { status: "running", waitingUntil: deadline });
              while (Date.now() < deadline && !controller.signal.aborted) {
                await new Promise((r) => setTimeout(r, 15_000));
                if (controller.signal.aborted) break;
                result = await fetchOne(account, controller.signal);
                if (result.status !== "no_code") break;
              }
            }
            if (controller.signal.aborted) {
              updateEntry(account.email, { status: "cancelled", waitingUntil: undefined });
              return;
            }
            updateEntry(account.email, { status: result.status, result, waitingUntil: undefined });
            pushHistory({
              at: Date.now(),
              emailMasked: maskEmail(account.email),
              status: result.status,
              senderDomain: result.senderAddress?.split("@")[1],
            });
          } catch {
            if (controller.signal.aborted) {
              updateEntry(account.email, { status: "cancelled", waitingUntil: undefined });
              return;
            }
            updateEntry(account.email, { status: "network_error", waitingUntil: undefined });
          }
        }
      };

      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, accounts.length) }, worker));
      setRunning(false);
      abortRef.current = null;
    },
    [fetchOne, pushHistory, updateEntry, waitForCode],
  );

  const cancel = () => abortRef.current?.abort();

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      textareaRef.current?.focus();
    }
  }

  // Display-only order: success, then no_code, then errors/other (stable).
  // `entries` itself stays in run order for retry/copy-failed.
  const sortedEntries = useMemo(() => sortResultEntries(entries), [entries]);
  // Email search over results (bulk runs): filter after sorting so the
  // success-first order holds inside the filtered view too.
  const visibleEntries = useMemo(
    () => filterResultEntries(sortedEntries, resultQuery),
    [sortedEntries, resultQuery],
  );
  const failed = entries.filter((e) => e.status !== "success" && e.status !== "queued" && e.status !== "running");
  const doneCount = entries.filter((e) => e.status !== "queued" && e.status !== "running").length;

  async function copyText(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback for browsers without async clipboard permission.
      const ta = document.createElement("textarea");
      ta.value = value;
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
    setTimeout(() => setCopiedKey(null), 1600);
  }

  function persistSaved(next: SavedAccount[]) {
    setSavedAccounts(next);
    try {
      if (next.length === 0) localStorage.removeItem(SAVED_ACCOUNTS_KEY);
      else localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
    } catch {
      /* storage full/blocked — list still works for this session */
    }
  }

  function saveAccountsFromInput() {
    const ac = ACCOUNTS_COPY[lang];
    const { accounts } = parseCredentialLines(saveInput);
    if (accounts.length === 0) {
      setSaveMsg(ac.invalidMsg);
      return;
    }
    persistSaved(mergeSavedAccounts(savedAccounts, accounts));
    setSaveInput("");
    setSaveMsg(ac.savedMsg(accounts.length));
  }

  function useSavedAccounts(list: SavedAccount[]) {
    setText(list.map(savedAccountLine).join("\n"));
    setTab("home");
  }

  function shareLink(network: "facebook" | "whatsapp" | "telegram") {
    const url = encodeURIComponent(shareUrl || window.location.href);
    const textParam = encodeURIComponent(t.heroTitle);
    const href =
      network === "facebook"
        ? `https://www.facebook.com/sharer/sharer.php?u=${url}`
        : network === "whatsapp"
          ? `https://wa.me/?text=${textParam}%20${url}`
          : `https://t.me/share/url?url=${url}&text=${textParam}`;
    window.open(href, "_blank", "noopener,noreferrer");
  }

  const tabs: Array<{ id: Tab; icon: string; label: string }> = [
    { id: "home", icon: "⌂", label: t.home },
    { id: "history", icon: "◷", label: t.history },
    { id: "accounts", icon: "▦", label: t.accounts },
    { id: "settings", icon: "⚙", label: t.settings },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 md:pb-10">
      {/* Sticky header — Design 1 shell, V3 console logo */}
      <header className="xm-header -mx-4 mb-2 px-4 sm:mb-4">
        <div className="mx-auto flex h-[54px] max-w-6xl sm:h-[62px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="xm-mono text-lg font-bold" style={{ color: "var(--xm-primary)" }} aria-hidden>
              &gt;
            </span>
            <div className="min-w-0">
              <p className="xm-mono truncate text-lg font-bold leading-tight">
                Xolve<span style={{ color: "var(--xm-primary)" }}>Mail</span>{" "}
                <span className="xm-cursor-blink" aria-hidden />
              </p>
              <p className="hidden truncate text-xs sm:block" style={{ color: "var(--xm-muted)" }}>
                {t.tagline}
              </p>
            </div>
          </div>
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
              className="xm-sm-btn"
              aria-label={t.theme}
            >
              {dark ? "☀" : "☾"}
            </button>
          </div>
        </div>
      </header>

      {/* Desktop tabs */}
      <nav className="mb-4 hidden gap-2 md:flex" aria-label="Main">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className="rounded-full px-4 py-1.5 text-sm font-bold"
            style={
              tab === item.id
                ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
                : { background: "var(--xm-card)", color: "var(--xm-muted)", border: "1px solid var(--xm-border)" }
            }
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      {tab === "home" && (
        <>
          {/* Hero — keyword H1 for search, tool right below it */}
          <section className="xm-appear mb-2.5 px-1 text-center sm:mb-4 sm:pt-2">
            <h1 className="mx-auto max-w-3xl text-[17px] font-extrabold leading-[1.3] tracking-tight sm:text-[24px] lg:max-w-4xl lg:text-[28px]">
              {t.heroTitle}
            </h1>
          </section>

          {/* Paste card — V3 console window */}
          <section className="xm-card mx-auto max-w-3xl overflow-hidden !rounded-[18px] !p-0 lg:max-w-4xl">
            <div className="xm-console-bar">
              <span className="xm-dot xm-dot-r" aria-hidden />
              <span className="xm-dot xm-dot-y" aria-hidden />
              <span className="xm-dot xm-dot-g" aria-hidden />
              <span className="ml-2 flex-1 truncate">xolvemail — bulk-fetch</span>
              <span style={{ color: lineCount > 50 ? "var(--xm-danger)" : undefined }}>
                {lineCount}/50
              </span>
            </div>
            <div className="p-3 sm:p-6">
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <h2 className="xm-mono text-xs font-bold uppercase tracking-[0.06em]" style={{ color: "var(--xm-muted)" }}>
                {t.accountLines}
              </h2>
              <p className="hidden text-xs sm:block" style={{ color: "var(--xm-muted)" }}>
                {t.pasteHint}
              </p>
            </div>
            <div className="xm-editor">
              <div className="xm-gutter" ref={gutterRef} aria-hidden>
                {rawLines.map((line, i) => (
                  <div key={i} className="xm-gutter-row" style={{ height: gutterHeights[i] ?? 22 }}>
                    <span>{i + 1}</span>
                    {line.trim() ? (
                      errorLineSet.has(i + 1) ? (
                        <span style={{ color: "var(--xm-danger)" }}>✕</span>
                      ) : (
                        <span style={{ color: "var(--xm-primary)" }}>✓</span>
                      )
                    ) : (
                      <span />
                    )}
                  </div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onScroll={(e) => {
                  if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                }}
                rows={4}
                spellCheck={false}
                autoComplete="off"
                placeholder={"email|refresh_token|client_id\nemail|refresh_token|client_id"}
                aria-label={t.pasteTitle}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={pasteFromClipboard} className="xm-sm-btn">
                📋 {t.paste}
              </button>
              <button
                type="button"
                onClick={() => { setText(""); setEntries([]); }}
                disabled={!text || running}
                className="xm-sm-btn"
              >
                {t.clear}
              </button>
              <span className="ml-auto hidden text-xs md:block" style={{ color: "var(--xm-muted)" }}>
                🔒 {t.formatLegacy}
              </span>
            </div>
            <p className="mt-1.5 truncate text-[11px] md:hidden" style={{ color: "var(--xm-muted)" }}>
              <code className="font-mono">email|token|client_id</code>
              {" · "}
              {t.formatLegacy}
            </p>

            {parsed.passwordDroppedCount > 0 && (
              <p
                className="mt-2 truncate rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ background: "var(--xm-warn-bg)", color: "var(--xm-warn-ink)" }}
                role="status"
              >
                ⚠ {parsed.passwordDroppedCount} {t.passwordDropped}
              </p>
            )}

            {parsed.accounts.length > 0 && (
              <div className="mt-2">
                <p className="text-[13px] font-semibold">
                  ✓ {parsed.accounts.length} {t.accountsReady}
                  {parsed.duplicates > 0 && (
                    <span style={{ color: "var(--xm-muted)" }}>
                      {" "}
                      · {parsed.duplicates} {t.duplicatesSkipped}
                    </span>
                  )}
                </p>
                <ul className="mt-1.5 max-h-[112px] space-y-1.5 overflow-y-auto pr-0.5">
                  {parsed.accounts.map((a) => (
                    <li
                      key={a.email}
                      className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5"
                      style={{ background: "var(--xm-bg)", border: "1px solid var(--xm-border)" }}
                    >
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">{maskEmail(a.email)}</span>
                      <button
                        type="button"
                        onClick={() => copyText(a.email, `email-${a.email}`)}
                        className="xm-sm-btn shrink-0 !px-2.5 !py-1 !text-[11px]"
                      >
                        {copiedKey === `email-${a.email}` ? `✓ ${t.copied}` : `📋 ${t.copyEmail}`}
                      </button>
                      {a.password && (
                        <button
                          type="button"
                          onClick={() => copyText(a.password as string, `pw-${a.email}`)}
                          className="xm-sm-btn shrink-0 !px-2.5 !py-1 !text-[11px]"
                        >
                          {copiedKey === `pw-${a.email}` ? `✓ ${t.copied}` : `🔑 ${t.copyPassword}`}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {parsed.errors.length > 0 && (
              <p className="mt-1.5 truncate text-[13px] font-semibold" style={{ color: "var(--xm-danger)" }}>
                {t.invalidLines}: {parsed.errors.map((e) => `#${e.line}`).join(", ")}
              </p>
            )}

            <label className="mt-2.5 flex cursor-pointer items-center gap-2.5 text-[13px] font-medium sm:mt-4 sm:text-sm">
              <input
                type="checkbox"
                checked={waitForCode}
                onChange={(e) => setWaitForCode(e.target.checked)}
                className="h-4.5 w-4.5 accent-[#0d7a55]"
              />
              {t.waitForCode}
            </label>

            {turnstileSiteKey && (
              <div className="mt-3">
                <p className="mb-2 text-sm font-semibold">
                  {humanVerified ? t.humanVerified : t.humanCheck}
                </p>
                <div ref={turnstileRef} />
              </div>
            )}

            <div className="mt-2.5 flex gap-2.5 sm:mt-4">
              <button
                type="button"
                disabled={running || parsed.accounts.length === 0 || (Boolean(turnstileSiteKey) && !humanVerified)}
                onClick={() => {
                  setResultQuery("");
                  runAccounts(parsed.accounts);
                }}
                className="xm-btn-primary flex-1 !rounded-2xl py-3 text-base sm:py-4 sm:text-lg"
              >
                ⚡ {running ? t.fetching : t.getCodes}
              </button>
              {running ? (
                <button
                  type="button"
                  onClick={cancel}
                  className="rounded-[14px] px-5 py-3.5 font-bold"
                  style={{ background: "var(--xm-soft)", color: "var(--xm-danger)" }}
                >
                  {t.cancel}
                </button>
              ) : null}
            </div>

            {running && entries.length > 0 && (
              <div className="mt-3" role="status" aria-live="polite">
                <div className="mb-1.5 flex justify-between text-xs font-semibold" style={{ color: "var(--xm-muted)" }}>
                  <span>{t.fetching}</span>
                  <span>
                    {doneCount}/{entries.length}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full" style={{ background: "var(--xm-soft)" }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${entries.length ? (doneCount / entries.length) * 100 : 0}%`,
                      background: "var(--xm-primary)",
                    }}
                  />
                </div>
              </div>
            )}
            </div>
          </section>

          {/* Results */}
          <section ref={resultsRef} className="mx-auto mt-4 max-w-3xl scroll-mt-[62px] sm:scroll-mt-[70px] lg:max-w-4xl">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">{t.results}</h2>
              {!running && failed.length > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => runAccounts(failed.map((e) => e.account))}
                    className="xm-chip px-3 py-1.5 text-xs"
                  >
                    ↻ {t.retryFailed} ({failed.length})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        failed.map((e) => `${e.account.email}|${e.account.refreshToken}|${e.account.clientId}`).join("\n"),
                        "failed-lines",
                      )
                    }
                    className="xm-chip px-3 py-1.5 text-xs"
                  >
                    {copiedKey === "failed-lines" ? `✓ ${t.copied}` : t.copyFailed}
                  </button>
                </div>
              )}
            </div>

            {entries.length >= 2 && (
              <div className="mb-2.5 flex items-center gap-2">
                <input
                  type="search"
                  value={resultQuery}
                  onChange={(e) => setResultQuery(e.target.value)}
                  placeholder={t.resultSearchPlaceholder}
                  aria-label={t.resultSearchPlaceholder}
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-xl px-3.5 py-2 text-sm outline-none"
                  style={{
                    background: "var(--xm-bg)",
                    color: "var(--xm-ink)",
                    border: "1px solid var(--xm-border)",
                  }}
                />
                <span
                  className="xm-mono shrink-0 text-xs font-semibold"
                  style={{ color: "var(--xm-muted)" }}
                  aria-live="polite"
                >
                  {visibleEntries.length}/{entries.length}
                </span>
                {resultQuery && (
                  <button
                    type="button"
                    onClick={() => setResultQuery("")}
                    className="xm-chip shrink-0 px-2.5 py-1 text-xs"
                    aria-label={t.clear}
                  >
                    ✕ {t.clear}
                  </button>
                )}
              </div>
            )}

            {entries.length === 0 ? (
              <p className="xm-card px-4 py-5 text-center text-sm" style={{ color: "var(--xm-muted)" }}>
                {t.noResults}
              </p>
            ) : visibleEntries.length === 0 ? (
              <p
                className="xm-card px-4 py-5 text-center text-sm"
                style={{ color: "var(--xm-muted)" }}
                role="status"
              >
                {t.resultSearchEmpty}
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {visibleEntries.map((entry) => (
                  <ResultTile
                    key={entry.account.email}
                    entry={entry}
                    t={t}
                    copied={copiedKey === entry.account.email}
                    onCopy={() => entry.result?.code && copyText(entry.result.code, entry.account.email)}
                    onPreview={() => setPreview(entry)}
                    onStopWaiting={cancel}
                  />
                ))}
              </div>
            )}
          </section>

          {/* How to use */}
          <section className="mx-auto mt-12 max-w-4xl">
            <h2 className="mb-4 text-[22px] font-extrabold tracking-tight sm:text-2xl">{t.howTitle}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {t.howSteps.map((step) => (
                <article key={step.title} className="xm-card xm-info p-5">
                  <h3 className="mb-1.5 text-[15px] font-bold">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                    {step.body}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Why safe + Features */}
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <section className="xm-card p-4 sm:p-5">
              <h2 className="mb-3 text-base font-extrabold">🔒 {t.whyTitle}</h2>
              <ul className="space-y-2.5">
                {t.whyItems.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed">
                    <span style={{ color: "var(--xm-primary)" }} aria-hidden>✓</span>
                    <span style={{ color: "var(--xm-muted)" }}>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="xm-card p-4 sm:p-5">
              <h2 className="mb-3 text-base font-extrabold">⚡ {t.featuresTitle}</h2>
              <ul className="space-y-2.5">
                {t.featureItems.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed">
                    <span style={{ color: "var(--xm-primary)" }} aria-hidden>✓</span>
                    <span style={{ color: "var(--xm-muted)" }}>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* FAQ */}
          <section className="mt-6">
            <h2 className="mb-4 text-[22px] font-extrabold tracking-tight sm:text-2xl">{t.faqTitle}</h2>
            <div className="grid items-start gap-2.5 lg:grid-cols-2">
              {t.faqs.map((faq) => (
                <details key={faq.q} className="xm-card px-4 py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold [&::-webkit-details-marker]:hidden">{faq.q}<span className="xm-mono text-lg leading-none" style={{ color: "var(--xm-primary)" }} aria-hidden>+</span></summary>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </section>

          {/* Share + related tools */}
          <section className="xm-card mt-6 p-4 text-center sm:p-5">
            <h2 className="mb-3 text-base font-extrabold">{t.shareTitle}</h2>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => shareLink("facebook")} className="xm-chip px-4 py-2 text-sm">
                Facebook
              </button>
              <button type="button" onClick={() => shareLink("whatsapp")} className="xm-chip px-4 py-2 text-sm">
                WhatsApp
              </button>
              <button type="button" onClick={() => shareLink("telegram")} className="xm-chip px-4 py-2 text-sm">
                Telegram
              </button>
              <button
                type="button"
                onClick={() => copyText(shareUrl || window.location.href, "share-link")}
                className="xm-chip px-4 py-2 text-sm"
              >
                {copiedKey === "share-link" ? `✓ ${t.copied}` : `⧉ ${t.copyLink}`}
              </button>
            </div>
          </section>

          <section className="mt-6">
            <h2 className="mb-4 text-[22px] font-extrabold tracking-tight sm:text-2xl">{t.relatedTitle}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { name: "Temp Mail", href: "/temp-mail", desc: t.toolTempMailDesc },
                { name: "2FA Generator", href: "/2fa", desc: t.tool2faDesc },
                { name: "FB UID Check", href: "/fb-uid", desc: t.toolFbUidDesc },
                { name: "Gmail Checker", href: "/gmail-checker", desc: t.toolGmailDesc },
              ].map((tool) => (
                <Link key={tool.href} href={tool.href} className="xm-card xm-info block p-5 text-center">
                  <p className="text-sm font-bold">{tool.name}</p>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                    {tool.desc}
                  </p>
                  <p className="mt-2 text-xs font-bold" style={{ color: "var(--xm-primary)" }}>
                    {t.openTool}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === "history" && (
        <section className="xm-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold">{t.history}</h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  localStorage.removeItem(HISTORY_KEY);
                }}
                className="xm-chip px-3 py-1.5 text-xs"
              >
                {t.clearHistory}
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm" style={{ color: "var(--xm-muted)" }}>
              {t.historyEmpty}
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: "var(--xm-border)" }}>
              {history.map((item, i) => (
                <li key={`${item.at}-${i}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{item.emailMasked}</p>
                    <p className="text-xs" style={{ color: "var(--xm-muted)" }}>
                      {new Date(item.at).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}
                      {item.senderDomain ? ` · ${item.senderDomain}` : ""}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold"
                    style={{
                      background: "var(--xm-soft)",
                      color: item.status === "success" ? "var(--xm-primary)" : "var(--xm-danger)",
                    }}
                  >
                    {item.status === "success" ? "✓" : "✕"} {item.status.replace(/_/g, " ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === "accounts" && (
        <section className="xm-card p-4 sm:p-5">
          <h2 className="text-lg font-extrabold">{ACCOUNTS_COPY[lang].title}</h2>
          <p
            className="mt-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold leading-relaxed"
            style={{ background: "var(--xm-warn-bg)", color: "var(--xm-warn-ink)" }}
            role="note"
          >
            {ACCOUNTS_COPY[lang].warning}
          </p>

          <label htmlFor="save-accounts-input" className="mb-2 mt-4 block text-sm font-bold">
            {ACCOUNTS_COPY[lang].addLabel}
          </label>
          <textarea
            id="save-accounts-input"
            value={saveInput}
            onChange={(e) => setSaveInput(e.target.value)}
            placeholder={ACCOUNTS_COPY[lang].placeholder}
            rows={3}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="xm-input xm-mono w-full resize-y p-3 text-[13px] leading-relaxed"
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={saveAccountsFromInput} className="xm-btn-primary px-5 py-2.5 text-sm">
              {ACCOUNTS_COPY[lang].save}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const clip = await navigator.clipboard.readText();
                  if (clip) setSaveInput(clip);
                } catch {
                  /* clipboard unavailable */
                }
              }}
              className="xm-sm-btn"
            >
              {t.paste}
            </button>
            {saveMsg && (
              <span className="text-[13px] font-semibold" style={{ color: "var(--xm-primary)" }} role="status">
                {saveMsg}
              </span>
            )}
          </div>

          {savedAccounts.length === 0 ? (
            <div className="mt-6 py-6 text-center">
              <div className="mb-2 text-4xl" aria-hidden>▦</div>
              <h3 className="text-base font-bold">{ACCOUNTS_COPY[lang].emptyTitle}</h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                {ACCOUNTS_COPY[lang].emptyBody}
              </p>
            </div>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">{ACCOUNTS_COPY[lang].count(savedAccounts.length)}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => useSavedAccounts(savedAccounts)} className="xm-sm-btn">
                    {ACCOUNTS_COPY[lang].useAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => persistSaved([])}
                    className="xm-sm-btn"
                    style={{ color: "var(--xm-danger)" }}
                  >
                    {ACCOUNTS_COPY[lang].clearAll}
                  </button>
                </div>
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {savedAccounts.map((a) => (
                  <li
                    key={a.email.toLowerCase()}
                    className="flex flex-wrap items-center gap-1.5 rounded-xl px-2.5 py-2"
                    style={{ background: "var(--xm-bg)", border: "1px solid var(--xm-border)" }}
                  >
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold">{maskEmail(a.email)}</span>
                    <button
                      type="button"
                      onClick={() => useSavedAccounts([a])}
                      className="xm-sm-btn shrink-0 !px-2.5 !py-1 !text-[11px]"
                      style={{ color: "var(--xm-primary)" }}
                    >
                      {ACCOUNTS_COPY[lang].use}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(a.email, `saved-email-${a.email}`)}
                      className="xm-sm-btn shrink-0 !px-2.5 !py-1 !text-[11px]"
                    >
                      {copiedKey === `saved-email-${a.email}` ? `✓ ${t.copied}` : `📋 ${t.copyEmail}`}
                    </button>
                    {a.password && (
                      <button
                        type="button"
                        onClick={() => copyText(a.password as string, `saved-pw-${a.email}`)}
                        className="xm-sm-btn shrink-0 !px-2.5 !py-1 !text-[11px]"
                      >
                        {copiedKey === `saved-pw-${a.email}` ? `✓ ${t.copied}` : `🔑 ${t.copyPassword}`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        persistSaved(savedAccounts.filter((x) => x.email.toLowerCase() !== a.email.toLowerCase()))
                      }
                      className="xm-sm-btn shrink-0 !px-2.5 !py-1 !text-[11px]"
                      style={{ color: "var(--xm-danger)" }}
                      aria-label={`${ACCOUNTS_COPY[lang].remove} ${maskEmail(a.email)}`}
                    >
                      {ACCOUNTS_COPY[lang].remove}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {tab === "settings" && (
        <section className="xm-card p-4 sm:p-5">
          <h2 className="mb-4 text-base font-bold">{t.settings}</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{t.language}</span>
              <div className="flex gap-2">
                {(["bn", "en"] as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className="rounded-full px-4 py-1.5 text-sm font-bold"
                    style={
                      lang === l
                        ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
                        : { background: "var(--xm-soft)", color: "var(--xm-primary)" }
                    }
                  >
                    {l === "bn" ? "বাংলা" : "English"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{t.theme}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDark(false)}
                  className="rounded-full px-4 py-1.5 text-sm font-bold"
                  style={
                    !dark
                      ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
                      : { background: "var(--xm-soft)", color: "var(--xm-primary)" }
                  }
                >
                  ☀ {t.light}
                </button>
                <button
                  type="button"
                  onClick={() => setDark(true)}
                  className="rounded-full px-4 py-1.5 text-sm font-bold"
                  style={
                    dark
                      ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
                      : { background: "var(--xm-soft)", color: "var(--xm-primary)" }
                  }
                >
                  ☾ {t.dark}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{t.history}</span>
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  localStorage.removeItem(HISTORY_KEY);
                }}
                className="xm-chip px-4 py-1.5 text-sm"
              >
                {t.clearHistory}
              </button>
            </div>
            <div
              className="rounded-2xl p-4"
              style={{ background: "var(--xm-soft)" }}
            >
              <h3 className="mb-1 text-sm font-bold">🔒 {t.securityTitle}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                {t.securityBody}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/privacy" className="xm-chip px-4 py-2 text-sm">{t.privacy}</Link>
              <Link href="/terms" className="xm-chip px-4 py-2 text-sm">{t.terms}</Link>
            </div>
          </div>
        </section>
      )}

      <footer className="mt-10 border-t pt-5 text-center" style={{ borderColor: "var(--xm-border)" }}>
        <nav className="mb-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold" aria-label="Footer">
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
          © {new Date().getFullYear()} XolveMail · {t.footerNote}
        </p>
      </footer>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md md:hidden"
        style={{
          background: "color-mix(in srgb, var(--xm-card) 90%, transparent)",
          borderColor: "var(--xm-border)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        aria-label="Main"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold"
              style={{ color: tab === item.id ? "var(--xm-primary)" : "var(--xm-muted)" }}
              aria-current={tab === item.id ? "page" : undefined}
            >
              {tab === item.id && (
                <span
                  className="absolute -top-px h-[3px] w-7 rounded-full"
                  style={{ background: "var(--xm-primary)", boxShadow: "0 0 12px var(--xm-primary)" }}
                  aria-hidden
                />
              )}
              <span className="text-lg leading-none" aria-hidden>
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Preview modal — plain text only, never raw HTML */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
          style={{ background: "rgba(4, 20, 13, 0.55)" }}
          role="dialog"
          aria-modal="true"
          aria-label={t.preview}
          onClick={() => setPreview(null)}
        >
          <div
            className="xm-card max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 sm:rounded-b-[20px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold">{preview.result?.subject || t.preview}</h3>
                <p className="truncate text-xs" style={{ color: "var(--xm-muted)" }}>
                  {preview.result?.sender} · {preview.account.email} · {timeAgo(preview.result?.receivedAt, t)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="xm-chip shrink-0 px-3 py-1.5 text-sm"
                aria-label={t.close}
              >
                ✕
              </button>
            </div>
            {preview.result?.code && (
              <p className="xm-code mb-3 text-3xl font-extrabold" style={{ color: "var(--xm-primary)" }}>
                {preview.result.code}
              </p>
            )}
            <pre
              className="whitespace-pre-wrap break-words rounded-xl p-3.5 font-sans text-sm leading-relaxed"
              style={{ background: "var(--xm-bg)", border: "1px solid var(--xm-border)" }}
            >
              {preview.result?.preview || "—"}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function ResultTile({
  entry,
  t,
  copied,
  onCopy,
  onPreview,
  onStopWaiting,
}: {
  entry: Entry;
  t: (typeof STRINGS)["bn"];
  copied: boolean;
  onCopy: () => void;
  onPreview: () => void;
  onStopWaiting: () => void;
}) {
  const { account, status, result } = entry;
  const isSuccess = status === "success" && result?.code;
  const isBusy = status === "queued" || status === "running";

  return (
    <article className="xm-card xm-appear min-w-0 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="xm-mono flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] text-[15px] font-bold uppercase"
            style={{ background: "var(--xm-glow)", color: "var(--xm-primary)" }}
            aria-hidden
          >
            {account.email.charAt(0)}
          </span>
          <p className="min-w-0 truncate text-sm font-semibold" title={account.email}>
            {account.email}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isBusy ? "xm-pulse" : ""}`}
          style={{
            background: "var(--xm-soft)",
            color: isSuccess ? "var(--xm-primary)" : isBusy ? "var(--xm-muted)" : "var(--xm-danger)",
          }}
        >
          {isSuccess ? "✓ " : isBusy ? "● " : "✕ "}
          {t.status[status]}
        </span>
      </div>

      {isSuccess ? (
        <>
          <p className="xm-code mt-1.5 text-[32px] font-extrabold leading-none" style={{ color: "var(--xm-primary)" }}>
            {result.code}
          </p>
          <p className="mt-1.5 truncate text-xs" style={{ color: "var(--xm-muted)" }}>
            {result.sender} · {timeAgo(result.receivedAt, t)} · {result.source === "junk" ? t.junk : t.inbox}
            {result.confidence ? ` · ${t.confidence[result.confidence]}` : ""}
          </p>
          {result.subject && (
            <p className="mt-0.5 truncate text-xs" style={{ color: "var(--xm-muted)" }} title={result.subject}>
              {result.subject}
            </p>
          )}
          {result.otherCodes && result.otherCodes.length > 0 && (
            <p className="mt-1 text-xs" style={{ color: "var(--xm-muted)" }}>
              {t.otherCodes}: <span className="xm-code">{result.otherCodes.join(" · ")}</span>
            </p>
          )}
          <div className="mt-2.5 flex gap-2">
            <button type="button" onClick={onCopy} className="xm-chip px-4 py-1.5 text-sm">
              {copied ? `✓ ${t.copied}` : `⧉ ${t.copy}`}
            </button>
            <button
              type="button"
              onClick={onPreview}
              className="rounded-full px-4 py-2 text-sm font-bold"
              style={{ background: "var(--xm-bg)", color: "var(--xm-muted)", border: "1px solid var(--xm-border)" }}
            >
              {t.preview}
            </button>
          </div>
          {result.messages && result.messages.length > 0 && (
            <MailboxList messages={result.messages} t={t} />
          )}
        </>
      ) : (
        <div className="mt-2">
          {entry.waitingUntil ? (
            <div className="flex items-center gap-3">
              <p className="xm-pulse text-sm font-semibold" style={{ color: "var(--xm-muted)" }}>
                ⏳ {t.waiting}
              </p>
              <button type="button" onClick={onStopWaiting} className="xm-chip px-3 py-1 text-xs">
                {t.stopWaiting}
              </button>
            </div>
          ) : (
            <>
              {result?.subject && (
                <p className="truncate text-xs" style={{ color: "var(--xm-muted)" }} title={result.subject}>
                  {result.sender} · {result.subject}
                </p>
              )}
              {result?.preview && (
                <button
                  type="button"
                  onClick={onPreview}
                  className="mt-2.5 rounded-full px-4 py-1.5 text-xs font-bold"
                  style={{ background: "var(--xm-bg)", color: "var(--xm-muted)", border: "1px solid var(--xm-border)" }}
                >
                  {t.preview}
                </button>
              )}
              {result?.messages && result.messages.length > 0 && (
                <MailboxList messages={result.messages} t={t} />
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
}

/** Expandable mailbox: all recent mails, tap one for the full text body. */
function MailboxList({
  messages,
  t,
}: {
  messages: MailboxMessage[];
  t: (typeof STRINGS)["bn"];
}) {
  const [open, setOpen] = useState(true);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => filterMessages(messages, query), [messages, query]);

  // A fresh mailbox for this tile should not stay hidden behind an old query.
  useEffect(() => {
    setQuery("");
    setOpenIndex(null);
  }, [messages]);

  return (
    <div className="mt-2.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-bold"
        style={{ background: "var(--xm-bg)", color: "var(--xm-ink)", border: "1px solid var(--xm-border)" }}
      >
        <span>
          ✉ {t.allMail} ({messages.length})
        </span>
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenIndex(null);
              }}
              placeholder={t.mailSearchPlaceholder}
              aria-label={t.mailSearchPlaceholder}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-xl px-3.5 py-2 text-sm outline-none"
              style={{
                background: "var(--xm-bg)",
                color: "var(--xm-ink)",
                border: "1px solid var(--xm-border)",
              }}
            />
            <span
              className="xm-mono shrink-0 text-xs font-semibold"
              style={{ color: "var(--xm-muted)" }}
              aria-live="polite"
            >
              {filtered.length}/{messages.length}
            </span>
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setOpenIndex(null);
                }}
                className="xm-chip shrink-0 px-2.5 py-1 text-xs"
                aria-label={t.clear}
              >
                ✕ {t.clear}
              </button>
            )}
          </div>
          {filtered.length === 0 ? (
            <p
              className="mt-1.5 rounded-xl px-3.5 py-3 text-center text-sm"
              style={{
                color: "var(--xm-muted)",
                border: "1px solid var(--xm-border)",
                background: "var(--xm-surface)",
              }}
              role="status"
            >
              {t.mailSearchEmpty}
            </p>
          ) : (
        <ul className="mt-1.5 space-y-1.5">
          {filtered.map((m, i) => {
            const expanded = openIndex === i;
            return (
              <li
                key={`${m.receivedAt}-${i}`}
                className="overflow-hidden rounded-xl"
                style={{ border: "1px solid var(--xm-border)", background: "var(--xm-surface)" }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(expanded ? null : i)}
                  aria-expanded={expanded}
                  className="w-full px-3.5 py-2 text-left"
                >
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                      {m.fromName || m.fromAddress || "—"}
                    </span>
                    {m.code && (
                      <span
                        className="xm-code shrink-0 rounded-full px-2 py-0.5 text-xs font-extrabold"
                        style={{ background: "var(--xm-glow)", color: "var(--xm-primary)" }}
                      >
                        {m.code}
                      </span>
                    )}
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        background: "var(--xm-soft)",
                        color: m.folder === "junk" ? "var(--xm-danger)" : "var(--xm-muted)",
                      }}
                    >
                      {m.folder === "junk" ? t.junkBadge : t.inboxBadge}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-medium" title={m.subject}>
                    {m.subject || "—"}
                  </span>
                  <span className="mt-0.5 block truncate text-xs" style={{ color: "var(--xm-muted)" }}>
                    {timeAgo(m.receivedAt, t)}
                    {m.preview ? ` · ${m.preview}` : ""}
                  </span>
                </button>
                {expanded && (
                  <div className="px-3.5 pb-3.5">
                    <p className="mb-1.5 truncate text-[11px]" style={{ color: "var(--xm-muted)" }}>
                      {m.fromAddress} · {t.fullMail}
                    </p>
                    {/* Sanitized plain text only — never raw HTML */}
                    <pre
                      className="max-h-[50dvh] overflow-y-auto whitespace-pre-wrap break-words rounded-xl p-3 font-sans text-sm leading-relaxed"
                      style={{ background: "var(--xm-bg)", border: "1px solid var(--xm-border)" }}
                    >
                      {m.bodyText || m.preview || t.noMailBody}
                    </pre>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
          )}
        </>
      )}
    </div>
  );
}
