"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { STRINGS, type Lang } from "@/lib/i18n";
import { maskEmail, parseCredentialLines, type ParsedAccount } from "@/lib/parser";
import type { FetchResult, FetchStatus, MailboxMessage } from "@/lib/types";

type Tab = "home" | "history" | "accounts" | "settings";
type EntryStatus = FetchStatus | "queued" | "running" | "cancelled";
type TimeWindow = "10m" | "1h" | "today" | "all";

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
const PREFS_KEY = "xolvemail_prefs_v1";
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

function sinceFor(window: TimeWindow): number | undefined {
  const now = Date.now();
  if (window === "10m") return now - 10 * 60_000;
  if (window === "1h") return now - 60 * 60_000;
  if (window === "today") {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  return undefined;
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
  const [lang, setLang] = useState<Lang>("bn");
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [text, setText] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [running, setRunning] = useState(false);
  const [senderKeyword, setSenderKeyword] = useState("");
  const [timeWindow, setTimeWindow] = useState<TimeWindow>("1h");
  const [waitForCode, setWaitForCode] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [preview, setPreview] = useState<Entry | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [humanVerified, setHumanVerified] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [logLines, setLogLines] = useState<Array<{ id: number; text: string; tone: "ok" | "err" | "dim" }>>([]);
  const logIdRef = useRef(0);
  const logRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const t = STRINGS[lang];

  const parsed = useMemo(() => parseCredentialLines(text), [text]);
  const rawLines = useMemo(() => text.split("\n"), [text]);
  const lineCount = useMemo(() => rawLines.filter((l) => l.trim()).length, [rawLines]);
  const errorLineSet = useMemo(() => new Set(parsed.errors.map((e) => e.line)), [parsed.errors]);

  const addLog = useCallback((text: string, tone: "ok" | "err" | "dim" = "dim") => {
    const time = new Date().toTimeString().slice(0, 8);
    logIdRef.current += 1;
    const id = logIdRef.current;
    setLogLines((prev) => [...prev.slice(-119), { id, text: `[${time}] ${text}`, tone }]);
  }, []);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logLines]);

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

  // Load prefs + history once.
  useEffect(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as {
        lang?: Lang;
        dark?: boolean;
      };
      if (prefs.lang) setLang(prefs.lang);
      if (prefs.dark) setDark(true);
      const hist = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as HistoryItem[];
      if (Array.isArray(hist)) setHistory(hist.slice(0, 200));
    } catch {
      /* ignore corrupt local data */
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, dark }));
    } catch {
      /* ignore */
    }
  }, [lang, dark]);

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
        body: JSON.stringify({
          email: account.email,
          refreshToken: account.refreshToken,
          clientId: account.clientId,
          senderKeyword: senderKeyword.trim() || undefined,
          sinceMs: sinceFor(timeWindow),
        }),
        signal,
      });
      const data = (await res.json().catch(() => ({}))) as FetchResult;
      if (!data.status) {
        return { status: res.status === 429 ? "rate_limited" : "graph_error", email: account.email };
      }
      return data;
    },
    [senderKeyword, timeWindow],
  );

  const runAccounts = useCallback(
    async (accounts: ParsedAccount[]) => {
      if (accounts.length === 0) return;
      const controller = new AbortController();
      abortRef.current = controller;
      setRunning(true);
      setLogLines([]);
      addLog(`$ fetch --accounts ${accounts.length} · ${t.logStart}`);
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
          addLog(`${maskEmail(account.email)} → graph/messages …`);
          try {
            let result = await fetchOne(account, controller.signal);
            // Wait-for-code polling: re-check every 15s, up to 2 minutes.
            if (waitForCode && result.status === "no_code") {
              const deadline = Date.now() + 2 * 60_000;
              updateEntry(account.email, { status: "running", waitingUntil: deadline });
              addLog(`${maskEmail(account.email)} · ${t.logWaiting}`);
              while (Date.now() < deadline && !controller.signal.aborted) {
                await new Promise((r) => setTimeout(r, 15_000));
                if (controller.signal.aborted) break;
                result = await fetchOne(account, controller.signal);
                if (result.status !== "no_code") break;
              }
            }
            if (controller.signal.aborted) {
              updateEntry(account.email, { status: "cancelled", waitingUntil: undefined });
              addLog(`${maskEmail(account.email)} · ${t.logCancelled}`, "err");
              return;
            }
            updateEntry(account.email, { status: result.status, result, waitingUntil: undefined });
            addLog(
              `${maskEmail(account.email)} · ${result.status === "success" ? "✓" : "✕"} ${t.status[result.status]}`,
              result.status === "success" ? "ok" : "err",
            );
            pushHistory({
              at: Date.now(),
              emailMasked: maskEmail(account.email),
              status: result.status,
              senderDomain: result.senderAddress?.split("@")[1],
            });
          } catch {
            if (controller.signal.aborted) {
              updateEntry(account.email, { status: "cancelled", waitingUntil: undefined });
              addLog(`${maskEmail(account.email)} · ${t.logCancelled}`, "err");
              return;
            }
            updateEntry(account.email, { status: "network_error", waitingUntil: undefined });
            addLog(`${maskEmail(account.email)} · ✕ ${t.status.network_error}`, "err");
          }
        }
      };

      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, accounts.length) }, worker));
      addLog(controller.signal.aborted ? t.logCancelled : t.logDone, controller.signal.aborted ? "err" : "ok");
      setRunning(false);
      abortRef.current = null;
    },
    [addLog, fetchOne, pushHistory, t, updateEntry, waitForCode],
  );

  const cancel = () => abortRef.current?.abort();

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      textareaRef.current?.focus();
      addLog(t.pasteFailed, "err");
    }
  }

  const failed = entries.filter((e) => e.status !== "success" && e.status !== "queued" && e.status !== "running");
  const doneCount = entries.filter((e) => e.status !== "queued" && e.status !== "running").length;

  async function copyText(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      /* clipboard unavailable */
    }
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
      <header className="xm-header -mx-4 mb-4 px-4">
        <div className="mx-auto flex h-[62px] max-w-6xl items-center justify-between gap-3">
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
            <Link href="/docs" className="xm-sm-btn hidden sm:block">
              {t.apiDocs}
            </Link>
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
            className="rounded-full px-4 py-2 text-sm font-bold"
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
          <section className="xm-appear mb-6 px-1 pt-3 text-center sm:pt-7">
            <p
              className="xm-mono mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              style={{ background: "var(--xm-soft)", color: "var(--xm-primary)" }}
            >
              <span className="h-[7px] w-[7px] rounded-full" style={{ background: "var(--xm-primary)", boxShadow: "0 0 10px var(--xm-primary)" }} aria-hidden />
              {t.freeBadge}
            </p>
            <h1 className="mx-auto max-w-3xl text-[29px] font-extrabold leading-[1.3] tracking-tight sm:text-[43px]">
              {t.heroTitle}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[15px] leading-[1.8]" style={{ color: "var(--xm-muted)" }}>
              {t.heroSub}
            </p>
          </section>

          {/* Paste card — V3 console window */}
          <section className="xm-card mx-auto max-w-3xl overflow-hidden !rounded-[18px] !p-0">
            <div className="xm-console-bar">
              <span className="xm-dot xm-dot-r" aria-hidden />
              <span className="xm-dot xm-dot-y" aria-hidden />
              <span className="xm-dot xm-dot-g" aria-hidden />
              <span className="ml-2 flex-1 truncate">xolvemail — bulk-fetch</span>
              <span style={{ color: lineCount > 50 ? "var(--xm-danger)" : undefined }}>
                {lineCount}/50
              </span>
            </div>
            <div className="p-4 sm:p-6">
            <div className="mb-2 flex items-center justify-between gap-3">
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
                  <div key={i} className="xm-gutter-row">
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
                rows={6}
                spellCheck={false}
                autoComplete="off"
                placeholder={"email|refresh_token|client_id\nemail|refresh_token|client_id"}
                aria-label={t.pasteTitle}
              />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button type="button" onClick={pasteFromClipboard} className="xm-sm-btn">
                📋 {t.paste}
              </button>
              <button
                type="button"
                onClick={() => setText("")}
                disabled={!text || running}
                className="xm-sm-btn"
              >
                {t.clear}
              </button>
              <span className="ml-auto hidden text-xs md:block" style={{ color: "var(--xm-muted)" }}>
                🔒 {t.formatLegacy}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs md:hidden" style={{ color: "var(--xm-muted)" }}>
              <span>
                {t.formatNew}: <code className="font-mono">email|refresh_token|client_id</code>
              </span>
              <span>🔒 {t.formatLegacy}</span>
            </div>

            {parsed.passwordDroppedCount > 0 && (
              <p
                className="mt-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                style={{ background: "var(--xm-warn-bg)", color: "var(--xm-warn-ink)" }}
                role="status"
              >
                ⚠ {parsed.passwordDroppedCount} {t.passwordDropped}
              </p>
            )}

            {parsed.accounts.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-semibold">
                  ✓ {parsed.accounts.length} {t.accountsReady}
                  {parsed.duplicates > 0 && (
                    <span style={{ color: "var(--xm-muted)" }}>
                      {" "}
                      · {parsed.duplicates} {t.duplicatesSkipped}
                    </span>
                  )}
                </p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {parsed.accounts.slice(0, 12).map((a) => (
                    <li key={a.email} className="xm-chip px-2.5 py-1 text-xs">
                      {maskEmail(a.email)}
                    </li>
                  ))}
                  {parsed.accounts.length > 12 && (
                    <li className="xm-chip px-2.5 py-1 text-xs">+{parsed.accounts.length - 12}</li>
                  )}
                </ul>
              </div>
            )}

            {parsed.errors.length > 0 && (
              <p className="mt-2 text-sm font-semibold" style={{ color: "var(--xm-danger)" }}>
                {t.invalidLines}: {parsed.errors.map((e) => `#${e.line}`).join(", ")}
              </p>
            )}

            {/* Quick sender chips + filters */}
            <p className="xm-mono mb-2 mt-5 text-xs font-bold uppercase tracking-[0.06em]" style={{ color: "var(--xm-muted)" }}>
              {t.quickSenders}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {["Facebook", "Google", "Instagram", "TikTok", "Microsoft"].map((name) => {
                const active = senderKeyword.toLowerCase() === name.toLowerCase();
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSenderKeyword(active ? "" : name)}
                    className={`xm-sender-chip${active ? " on" : ""}`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="xm-mono mb-1.5 block text-xs font-bold uppercase tracking-[0.06em]" style={{ color: "var(--xm-muted)" }} htmlFor="xm-time">
                  {t.timeWindow}
                </label>
                <select
                  id="xm-time"
                  value={timeWindow}
                  onChange={(e) => setTimeWindow(e.target.value as TimeWindow)}
                  className="xm-input w-full px-3.5 py-2.5 text-sm"
                >
                  {(Object.keys(t.timeOptions) as TimeWindow[]).map((key) => (
                    <option key={key} value={key}>
                      {t.timeOptions[key]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="xm-mono mb-1.5 block text-xs font-bold uppercase tracking-[0.06em]" style={{ color: "var(--xm-muted)" }} htmlFor="xm-sender">
                  {t.customSender}
                </label>
                <input
                  id="xm-sender"
                  value={senderKeyword}
                  onChange={(e) => setSenderKeyword(e.target.value)}
                  placeholder={t.senderFilter}
                  className="xm-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={waitForCode}
                onChange={(e) => setWaitForCode(e.target.checked)}
                className="h-4.5 w-4.5 accent-[#0d7a55]"
              />
              {t.waitForCode}
            </label>

            {turnstileSiteKey && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-semibold">
                  {humanVerified ? t.humanVerified : t.humanCheck}
                </p>
                <div ref={turnstileRef} />
              </div>
            )}

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                disabled={running || parsed.accounts.length === 0 || (Boolean(turnstileSiteKey) && !humanVerified)}
                onClick={() => runAccounts(parsed.accounts)}
                className="xm-btn-primary flex-1 py-3.5 text-base"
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
              <div className="mt-4" role="status" aria-live="polite">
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
            {/* Live log — masked emails + status only, never token/code */}
            <div className="xm-log border-t" style={{ borderColor: "var(--xm-border)" }} ref={logRef} aria-label={t.liveLog} aria-live="polite">
              {logLines.length === 0 ? (
                <div>
                  <span className="xm-log-time">{t.logReady}</span>
                </div>
              ) : (
                logLines.map((line) => (
                  <div
                    key={line.id}
                    className={line.tone === "ok" ? "xm-log-ok" : line.tone === "err" ? "xm-log-err" : undefined}
                  >
                    {line.text}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Results */}
          <section className="mt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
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

            {entries.length === 0 ? (
              <p className="xm-card px-4 py-8 text-center text-sm" style={{ color: "var(--xm-muted)" }}>
                {t.noResults}
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {entries.map((entry) => (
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
            <div className="space-y-2.5">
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
            <div className="grid gap-3 sm:grid-cols-3">
              {["Temp Mail", "2FA Generator", "FB UID Check"].map((name) => (
                <article key={name} className="xm-card xm-info p-5 text-center" aria-disabled="true">
                  <p className="text-sm font-bold">{name}</p>
                  <p
                    className="mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ background: "var(--xm-soft)", color: "var(--xm-primary)" }}
                  >
                    {t.comingSoon}
                  </p>
                </article>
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
        <section className="xm-card p-5 text-center sm:p-8">
          <div className="mb-3 text-4xl" aria-hidden>
            ▦
          </div>
          <h2 className="text-lg font-bold">{t.accountsTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
            {t.accountsBody}
          </p>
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
              <Link href="/docs" className="xm-chip px-4 py-2 text-sm">{t.apiDocs}</Link>
            </div>
          </div>
        </section>
      )}

      <footer className="mt-10 border-t pt-5 text-center" style={{ borderColor: "var(--xm-border)" }}>
        <nav className="mb-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold" aria-label="Footer">
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/terms">{t.terms}</Link>
          <Link href="/docs">{t.apiDocs}</Link>
        </nav>
        <p className="mx-auto max-w-md text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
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
    <article className="xm-card xm-appear min-w-0 p-4">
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
          <p className="xm-code mt-2 text-[34px] font-extrabold leading-none" style={{ color: "var(--xm-primary)" }}>
            {result.code}
          </p>
          <p className="mt-2 truncate text-xs" style={{ color: "var(--xm-muted)" }}>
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
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={onCopy} className="xm-chip px-4 py-2 text-sm">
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
  const [open, setOpen] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold"
        style={{ background: "var(--xm-bg)", color: "var(--xm-ink)", border: "1px solid var(--xm-border)" }}
      >
        <span>
          ✉ {t.allMail} ({messages.length})
        </span>
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <ul className="mt-2 space-y-2">
          {messages.map((m, i) => {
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
                  className="w-full px-3.5 py-2.5 text-left"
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
    </div>
  );
}
