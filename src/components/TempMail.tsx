"use client";

import Link from "next/link";
import ToolNav, { MobileBottomNav, SettingsMenu } from "@/components/ToolNav";
import { LogoMark } from "@/components/Logo";
import { useCallback, useEffect, useRef, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { usePrefs } from "@/lib/use-prefs";
import {
  DEFAULT_TEMP_DOMAIN,
  TEMP_MAIL_DOMAINS,
  withDomain,
  type TempMailDomain,
  type TempMailMessage,
  type TempMailSummary,
} from "@/lib/temp-mail";

const STORAGE_KEY = "xolvemail_temp_v1";
const MAX_AGE_MS = 55 * 60_000; // provider deletes mail after ~1 hour

const T = {
  bn: {
    title: "Temp Mail — ফ্রি অস্থায়ী ইমেইল ঠিকানা",
    sub: "এক ক্লিকে disposable email address নিন, verification mail এখানেই পড়ুন। Login লাগবে না, address ও mail প্রায় ১ ঘণ্টা পর provider নিজে মুছে ফেলে।",
    yourAddress: "আপনার অস্থায়ী ঠিকানা",
    generating: "ঠিকানা তৈরি হচ্ছে…",
    copy: "কপি করুন",
    copied: "কপি হয়েছে ✓",
    newAddress: "নতুন ঠিকানা",
    deleteAddress: "ঠিকানা মুছুন",
    inbox: "Inbox",
    refresh: "Refresh",
    autoRefresh: "Auto-refresh (১৫ সেকেন্ড)",
    empty: "এখনো কোনো mail আসেনি। উপরের ঠিকানায় mail পাঠান, তারপর Refresh চাপুন বা auto-refresh চালু রাখুন।",
    loadingInbox: "Inbox দেখা হচ্ছে…",
    backToInbox: "← Inbox-এ ফিরুন",
    noBody: "(কোনো লেখা নেই)",
    errorProvider: "Temp mail service এখন সাড়া দিচ্ছে না। একটু পরে আবার চেষ্টা করুন — কোনো ভুয়া inbox দেখানো হয় না।",
    errorRate: "অনেক বেশি request হয়েছে। একটু অপেক্ষা করে আবার চেষ্টা করুন।",
    retry: "আবার চেষ্টা করুন",
    deleted: "ঠিকানা মুছে ফেলা হয়েছে। নতুন ঠিকানা নিতে নিচের বোতাম চাপুন।",
    getAddress: "ঠিকানা নিন",
    domainLabel: "Domain বাছুন",
    usernamePlaceholder: "নিজের username (ঐচ্ছিক)",
    applyAddress: "এই ঠিকানা নিন",
    domainNote: "সব domain-এর mail একই inbox-এ আসে — যেটা কম block হয় সেটা বাছুন।",
    usernameError: "এই username নেওয়া যাচ্ছে না — ৩–৩০ অক্ষর (a-z, 0-9, . _ -) দিয়ে অন্য নাম চেষ্টা করুন।",
    disclosure:
      "স্বচ্ছতা: এই tool-এর mail তৃতীয় পক্ষের disposable mail service-এর server দিয়ে যায় এবং তাদের কাছেই থাকে (প্রায় ১ ঘণ্টা)। CodeByXolve কোনো mail বা ঠিকানা সংরক্ষণ করে না। গুরুত্বপূর্ণ বা ব্যক্তিগত account-এর জন্য temp mail ব্যবহার করবেন না — password reset পরে আর পাবেন না।",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. ঠিকানা copy করুন", body: "পেজ খুললেই একটা অস্থায়ী ঠিকানা তৈরি হয়ে যায়। Copy করে যেখানে verification mail দরকার সেখানে বসান।" },
      { title: "২. Mail আসার অপেক্ষা করুন", body: "Auto-refresh চালু থাকলে প্রতি ১৫ সেকেন্ডে inbox নিজে নিজে check হয়। চাইলে Refresh চেপেও দেখতে পারেন।" },
      { title: "৩. Mail পড়ে code নিন", body: "Mail-এ click করলে পুরো লেখা নিরাপদ plain text হিসেবে দেখাবে — সেখান থেকে verification code copy করুন।" },
    ],
    faqTitle: "সাধারণ প্রশ্ন",
    faqs: [
      { q: "Temp mail কতক্ষণ থাকে?", a: "তৃতীয় পক্ষের service প্রায় ১ ঘণ্টা পর mail মুছে ফেলে। এর মধ্যে code নিয়ে নিন; পরে ওই ঠিকানায় আর ঢোকা যাবে না।" },
      { q: "এটা কি ফ্রি? Login লাগবে?", a: "সম্পূর্ণ ফ্রি, কোনো login বা signup লাগবে না।" },
      { q: "আমার mail কি CodeByXolve সংরক্ষণ করে?", a: "না। Mail তৃতীয় পক্ষের server দিয়ে যায় এবং তাদের কাছেই থাকে। CodeByXolve শুধু আপনার browser-এ দেখানোর জন্য pass করে — কিছুই store বা log করে না।" },
      { q: "কোন কাজে temp mail ব্যবহার করা উচিত নয়?", a: "Bank, মূল email বা গুরুত্বপূর্ণ account-এ নয় — ঠিকানা হারালে password reset আর পাবেন না। শুধু একবারের verification বা spam এড়ানোর জন্য ব্যবহার করুন।" },
      { q: "Mail আসছে না কেন?", a: "কিছু site disposable domain block করে, আবার কারো mail আসতে কয়েক মিনিট লাগে। নতুন ঠিকানা নিয়ে আবার চেষ্টা করুন, অথবা spam/junk-এর বদলে সরাসরি এখানে refresh করুন।" },
    ],
  },
  en: {
    title: "Temp Mail — Free Disposable Email Address",
    sub: "Get a disposable email address in one click and read verification mail right here. No login; the provider deletes the address and its mail after about 1 hour.",
    yourAddress: "Your temporary address",
    generating: "Generating address…",
    copy: "Copy",
    copied: "Copied ✓",
    newAddress: "New address",
    deleteAddress: "Delete address",
    inbox: "Inbox",
    refresh: "Refresh",
    autoRefresh: "Auto-refresh (15s)",
    empty: "No mail yet. Send mail to the address above, then press Refresh or keep auto-refresh on.",
    loadingInbox: "Checking inbox…",
    backToInbox: "← Back to inbox",
    noBody: "(no text)",
    errorProvider: "The temp mail service is not responding right now. Try again shortly — we never show a fake inbox.",
    errorRate: "Too many requests. Wait a moment and try again.",
    retry: "Try again",
    deleted: "Address deleted. Press the button below for a new one.",
    getAddress: "Get an address",
    domainLabel: "Choose domain",
    usernamePlaceholder: "Custom username (optional)",
    applyAddress: "Use this address",
    domainNote: "Mail for every domain arrives in the same inbox — pick the one least likely to be blocked.",
    usernameError: "That username cannot be used — try another (3–30 chars: a-z, 0-9, . _ -).",
    disclosure:
      "Transparency: mail for this tool passes through and is held by the third-party disposable mail service (for about 1 hour). CodeByXolve stores no mail and no addresses. Never use temp mail for important accounts — you will not be able to reset the password later.",
    howTitle: "How to use",
    how: [
      { title: "1. Copy the address", body: "A temporary address is created as soon as the page opens. Copy it wherever a verification email is needed." },
      { title: "2. Wait for mail", body: "With auto-refresh on, the inbox checks itself every 15 seconds. You can also press Refresh anytime." },
      { title: "3. Read and take the code", body: "Click a message to read it as safe plain text, then copy your verification code." },
    ],
    faqTitle: "FAQ",
    faqs: [
      { q: "How long does temp mail last?", a: "The third-party service deletes mail after about 1 hour. Take your code within that window; the address cannot be recovered later." },
      { q: "Is it free? Do I need to log in?", a: "Completely free, with no login or signup." },
      { q: "Does CodeByXolve store my mail?", a: "No. Mail passes through the third-party service's servers and stays with them. CodeByXolve only passes it to your browser — nothing is stored or logged." },
      { q: "What should I not use temp mail for?", a: "Banking, your main email, or any important account — if the address is gone, password resets are gone too. Use it for one-time verification and spam avoidance." },
      { q: "Why is no mail arriving?", a: "Some sites block disposable domains, and some mail takes a few minutes. Try a new address, and keep refreshing here." },
    ],
  },
} as const;

interface Mailbox { address: string; session: string; createdAt: number }

async function api(payload: Record<string, string>) {
  const res = await fetch("/api/temp-mail", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "provider_unavailable");
  return data;
}

export default function TempMail() {
  const { lang, dark, setLang, setDark } = usePrefs();
  const [mailbox, setMailbox] = useState<Mailbox | null>(null);
  const [messages, setMessages] = useState<TempMailSummary[]>([]);
  const [open, setOpen] = useState<TempMailMessage | null>(null);
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [auto, setAuto] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [domain, setDomain] = useState<TempMailDomain>(DEFAULT_TEMP_DOMAIN);
  const [username, setUsername] = useState("");
  const mailboxRef = useRef<Mailbox | null>(null);
  mailboxRef.current = mailbox;
  const t = T[lang];
  const s = STRINGS[lang];

  const fail = useCallback((e: unknown) => {
    setError(
      e instanceof Error && e.message === "rate_limited"
        ? "rate"
        : e instanceof Error &&
            (e.message === "username_unavailable" || e.message === "invalid_username")
          ? "username"
          : "provider",
    );
  }, []);

  const refresh = useCallback(async (box: Mailbox) => {
    setRefreshing(true);
    try {
      const data = await api({ action: "list", session: box.session });
      setMessages((data.messages as TempMailSummary[]) ?? []);
      setError(null);
    } catch (e) { fail(e); } finally { setRefreshing(false); }
  }, [fail]);

  const create = useCallback(async (chosenDomain?: TempMailDomain, chosenUsername?: string) => {
    setBusy(true); setError(null); setDeleted(false); setOpen(null); setMessages([]);
    try {
      const payload: Record<string, string> = { action: "new", domain: chosenDomain ?? DEFAULT_TEMP_DOMAIN };
      if (chosenUsername?.trim()) payload.username = chosenUsername.trim();
      const data = await api(payload);
      const box: Mailbox = { address: String(data.address), session: String(data.session), createdAt: Date.now() };
      setMailbox(box);
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(box)); } catch { /* ignore */ }
      await refresh(box);
    } catch (e) { fail(e); } finally { setBusy(false); }
  }, [fail, refresh]);

  useEffect(() => {
    let restored: Mailbox | null = null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Mailbox;
        if (parsed.address && parsed.session && Date.now() - parsed.createdAt < MAX_AGE_MS) restored = parsed;
      }
    } catch { /* ignore */ }
    if (restored) {
      setMailbox(restored); setBusy(false);
      void refresh(restored);
    } else {
      void create();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!auto || !mailbox) return;
    const id = setInterval(() => { if (mailboxRef.current) void refresh(mailboxRef.current); }, 15_000);
    return () => clearInterval(id);
  }, [auto, mailbox, refresh]);

  async function copyAddress() {
    if (!mailbox) return;
    try { await navigator.clipboard.writeText(mailbox.address); } catch { /* ignore */ }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  async function readMessage(id: string) {
    if (!mailbox) return;
    setRefreshing(true);
    try {
      const data = await api({ action: "read", session: mailbox.session, id });
      setOpen(data.message as TempMailMessage);
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
      setError(null);
    } catch (e) { fail(e); } finally { setRefreshing(false); }
  }

  async function deleteAddress() {
    if (!mailbox) return;
    const box = mailbox;
    setMailbox(null); setMessages([]); setOpen(null); setDeleted(true);
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    await api({ action: "delete", session: box.session, address: box.address }).catch(() => null);
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-[calc(156px+env(safe-area-inset-bottom))] lg:max-w-6xl lg:pb-14 lg:px-6">
      <header className="xm-header -mx-4 mb-5 px-4 lg:-mx-6 lg:mb-3 lg:px-6"><div className="mx-auto flex h-[62px] max-w-3xl items-center justify-between gap-3 lg:h-[52px] lg:max-w-6xl">
        <Link href="/" className="flex items-center gap-3">
          <LogoMark size={38} />
          <span>
            <span className="xm-mono block text-lg font-bold leading-tight">
              CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span>{" "}
              <span className="xm-cursor-blink" aria-hidden />
            </span>
            <span className="block text-xs sm:text-sm" style={{ color: "var(--xm-muted)" }}>{s.tagline}</span>
          </span>
        </Link>
          <ToolNav current="/temp-mail" lang={lang} />
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="xm-sm-btn xm-mono" aria-label={s.language}>
            {lang === "bn" ? "EN" : "বাং"}
          </button>
          <button type="button" onClick={() => setDark(!dark)} className="xm-sm-btn xm-mono" aria-label={s.theme}>
            {dark ? "☀" : "☾"}
          </button>
            <SettingsMenu lang={lang} dark={dark} setLang={setLang} setDark={setDark} />
        </div>
      </div></header>

      <div className="lg:max-w-2xl">
        <h1 className="mb-1 mt-1.5 text-[19px] font-extrabold leading-snug sm:text-3xl lg:mb-1 lg:mt-2 lg:text-[28px] lg:leading-tight">{t.title}</h1>
        <p className="mb-3 line-clamp-2 text-[13px] leading-relaxed sm:line-clamp-none sm:text-base lg:mb-6" style={{ color: "var(--xm-muted)" }}>{t.sub}</p>
      </div>

      {error && (
        <div className="xm-card mb-4 p-4" role="alert" style={{ background: "var(--xm-danger-bg)", borderColor: "var(--xm-danger)" }}>
          <p className="text-sm font-semibold" style={{ color: "var(--xm-danger)" }}>
            {error === "rate" ? t.errorRate : error === "username" ? t.usernameError : t.errorProvider}
          </p>
          <button type="button" className="xm-sm-btn mt-3" onClick={() => (mailbox ? void refresh(mailbox) : void create())}>
            {t.retry}
          </button>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-5">
      <section className="xm-card p-3 sm:p-5 lg:col-start-1 lg:row-start-1" aria-label={t.yourAddress}>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: "var(--xm-muted)" }}>{t.yourAddress}</p>
        {deleted && !mailbox ? (
          <>
            <p className="mb-3 text-sm" style={{ color: "var(--xm-muted)" }}>{t.deleted}</p>
            <button type="button" className="xm-btn-primary px-5 py-2.5 text-sm" onClick={() => void create()} disabled={busy}>{t.getAddress}</button>
          </>
        ) : (
          <>
            <div className="xm-input xm-mono break-all px-3 py-3 text-base font-bold sm:text-lg" aria-live="polite">
              {busy && !mailbox ? t.generating : mailbox?.address ?? "—"}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t.usernamePlaceholder}
                aria-label={t.usernamePlaceholder}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                maxLength={30}
                className="xm-input xm-mono min-w-0 flex-1 px-3 py-2.5 text-sm"
              />
              <span aria-hidden className="font-bold" style={{ color: "var(--xm-muted)" }}>@</span>
              <select
                value={domain}
                aria-label={t.domainLabel}
                onChange={(e) => {
                  const next = e.target.value as TempMailDomain;
                  setDomain(next);
                  if (mailbox) {
                    const box = { ...mailbox, address: withDomain(mailbox.address, next) };
                    setMailbox(box);
                    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(box)); } catch { /* ignore */ }
                  }
                }}
                className="xm-input px-2.5 py-2.5 text-sm font-semibold"
              >
                {TEMP_MAIL_DOMAINS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <button
                type="button"
                className="xm-sm-btn !px-4 !py-2.5"
                disabled={busy}
                onClick={() => void create(domain, username)}
              >
                {t.applyAddress}
              </button>
            </div>
            <p className="mt-1.5 text-xs" style={{ color: "var(--xm-muted)" }}>{t.domainNote}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="xm-btn-primary px-5 py-2.5 text-sm" onClick={() => void copyAddress()} disabled={!mailbox}>
                {copied ? t.copied : t.copy}
              </button>
              <button type="button" className="xm-sm-btn !px-4 !py-2.5" onClick={() => void create(domain)} disabled={busy}>{t.newAddress}</button>
              <button type="button" className="xm-sm-btn !px-4 !py-2.5" style={{ color: "var(--xm-danger)" }} onClick={() => void deleteAddress()} disabled={!mailbox}>
                {t.deleteAddress}
              </button>
            </div>
          </>
        )}
      </section>

      {mailbox && (
        <section className="xm-card mt-4 p-4 sm:p-5 lg:sticky lg:top-[78px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0" aria-label={t.inbox}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">{t.inbox}{messages.length > 0 ? ` (${messages.length})` : ""}</h2>
            <div className="flex items-center gap-3">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--xm-muted)" }}>
                <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
                {t.autoRefresh}
              </label>
              <button type="button" className="xm-sm-btn" onClick={() => void refresh(mailbox)} disabled={refreshing}>
                {refreshing ? "…" : t.refresh}
              </button>
            </div>
          </div>

          {open ? (
            <article>
              <button type="button" className="mb-3 text-sm font-bold" style={{ color: "var(--xm-primary)" }} onClick={() => setOpen(null)}>
                {t.backToInbox}
              </button>
              <h3 className="break-words text-base font-extrabold">{open.subject}</h3>
              <p className="mt-1 break-all text-xs" style={{ color: "var(--xm-muted)" }}>{open.from}{open.date ? ` · ${open.date}` : ""}</p>
              <pre className="mt-3 whitespace-pre-wrap break-words rounded-xl p-4 text-sm leading-relaxed" style={{ background: "var(--xm-surface2)", border: "1px solid var(--xm-border)", fontFamily: "inherit" }}>
                {open.body || t.noBody}
              </pre>
            </article>
          ) : messages.length === 0 ? (
            <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>{refreshing ? t.loadingInbox : t.empty}</p>
          ) : (
            <ul className="xm-scroll-list divide-y lg:max-h-[560px] lg:overflow-y-auto lg:pr-1" style={{ borderColor: "var(--xm-border)" }}>
              {messages.map((m) => (
                <li key={m.id}>
                  <button type="button" className="w-full py-3 text-left" onClick={() => void readMessage(m.id)}>
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`min-w-0 truncate text-sm ${m.read ? "" : "font-extrabold"}`}>{m.from}</span>
                      <span className="flex-none text-xs" style={{ color: "var(--xm-muted)" }}>{m.date}</span>
                    </span>
                    <span className={`block truncate text-sm ${m.read ? "" : "font-bold"}`}>{m.subject}</span>
                    {m.excerpt && <span className="block truncate text-xs" style={{ color: "var(--xm-muted)" }}>{m.excerpt}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <p className="xm-card mt-4 p-4 text-xs leading-relaxed sm:text-sm lg:col-start-1 lg:row-start-2" style={{ background: "var(--xm-warn-bg)", color: "var(--xm-warn-ink)" }}>
        {t.disclosure}
      </p>
      </div>

      <section className="mt-8 lg:mt-12">
        <h2 className="mb-3 text-xl font-extrabold">{t.howTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {t.how.map((step) => (
            <div key={step.title} className="xm-card xm-info p-4">
              <h3 className="mb-1.5 text-sm font-extrabold">{step.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-xl font-extrabold">{t.faqTitle}</h2>
        <div className="xm-workspace grid items-start gap-3 lg:grid-cols-2">
          {t.faqs.map((faq) => (
            <details key={faq.q} className="xm-card xm-info p-4">
              <summary className="cursor-pointer text-sm font-extrabold">{faq.q}</summary>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="mt-10 border-t pt-5 text-center" style={{ borderColor: "var(--xm-border)" }}>
        <nav className="mb-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold" aria-label="Footer">
          <Link href="/">Outlook Code</Link>
          <Link href="/temp-mail">Temp Mail</Link>
          <Link href="/privacy">{s.privacy}</Link>
          <Link href="/terms">{s.terms}</Link>
        </nav>
        <p className="mb-1 flex items-center justify-center gap-2 text-sm font-bold">
          <LogoMark size={24} />
          <span>CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span> — by{" "}
          <a href="https://xolvekart.netlify.app" target="_blank" rel="noopener noreferrer" style={{ color: "var(--xm-primary)" }}>
            XolveKart
          </a></span>
        </p>
        <p suppressHydrationWarning className="mx-auto max-w-md text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
          © {new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "Asia/Dhaka" }).format(new Date())} CodeByXolve · {s.footerNote}
        </p>
      </footer>
      <MobileBottomNav current="/temp-mail" lang={lang} />
    </main>
  );
}
