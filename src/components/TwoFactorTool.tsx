"use client";

import Link from "next/link";
import ToolNav from "@/components/ToolNav";
import { useCallback, useEffect, useRef, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { usePrefs } from "@/lib/use-prefs";
import {
  counterForTime,
  decodeBase32,
  formatCode,
  hotp,
  parseSecretInput,
  periodProgress,
  secondsRemaining,
  type ParsedOtpAuth,
} from "@/lib/totp";

/**
 * 2FA (TOTP) generator. Everything runs in this tab: the secret is kept only
 * in React state (browser memory) — never sent to a server, never written to
 * localStorage, never logged. Refreshing the page wipes it.
 */

interface Account extends ParsedOtpAuth {
  id: string;
}

const TEXT = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · সম্পূর্ণ ব্রাউজারে",
    title: "2FA Code Generator — TOTP Authenticator",
    intro:
      "Google Authenticator-এর মতো ৬ ডিজিটের 2FA code তৈরি করুন সরাসরি ব্রাউজারে। Secret key (base32) বা otpauth:// link paste করুন — প্রতি ৩০ সেকেন্ডে নতুন code নিজে নিজে আসবে।",
    nameLabel: "নাম (ঐচ্ছিক)",
    namePlaceholder: "যেমন: আমার Gmail",
    secretLabel: "Secret key বা otpauth:// link",
    secretPlaceholder: "JBSWY3DPEHPK3PXP অথবা otpauth://totp/…",
    add: "Code তৈরি করুন",
    paste: "পেস্ট",
    accountsTitle: "আপনার code",
    clearAll: "সব মুছুন",
    empty:
      "এখনো কোনো account যোগ করা হয়নি। উপরে secret key paste করে “Code তৈরি করুন” চাপুন — একসাথে অনেকগুলো account রাখা যাবে।",
    remove: "মুছুন",
    nextCode: "পরের code",
    counter: "Counter",
    secondsLeft: "সেকেন্ড বাকি",
    unnamed: "Account",
    securityTitle: "🔒 Secret শুধু আপনার ব্রাউজারে",
    securityItems: [
      "Secret key কখনো server-এ পাঠানো হয় না — code তৈরি হয় আপনার ব্রাউজারেই (WebCrypto দিয়ে)।",
      "কিছুই সংরক্ষণ করা হয় না: localStorage-এও নয়, log-এও নয়। Page refresh করলেই সব মুছে যাবে।",
      "Secret key মানেই আপনার account-এর চাবি — কারো সাথে share করবেন না, screenshot-এও রাখবেন না।",
      "প্রতিদিনের ব্যবহারের জন্য ফোনে authenticator app (Google/Microsoft Authenticator, Authy) ব্যবহার করাই নিরাপদ; এই tool দ্রুত code দেখার জন্য।",
    ],
    errors: {
      empty_input: "আগে secret key বা otpauth:// link paste করুন।",
      empty_secret: "Secret key খালি — ঠিকমতো paste করুন।",
      invalid_secret_character:
        "Secret key-তে ভুল অক্ষর আছে। Base32 secret-এ শুধু A–Z ও 2–7 থাকে।",
      invalid_secret_length: "Secret key-এর দৈর্ঘ্য ঠিক নেই — পুরোটা copy হয়েছে কিনা দেখুন।",
      invalid_otpauth_uri: "otpauth:// link-টা ঠিকমতো পড়া যাচ্ছে না।",
      unsupported_otp_type: "এই ধরনের OTP link supported নয় (শুধু totp/hotp)।",
      missing_secret: "Link-এ secret নেই।",
      unsupported_algorithm: "এই algorithm supported নয় (SHA1/SHA256/SHA512 চলবে)।",
      invalid_digits: "Code-এর digit সংখ্যা supported নয় (৬ বা ৮)।",
      invalid_period: "Period ঠিক নেই।",
      invalid_counter: "Counter ঠিক নেই।",
      fallback: "Secret পড়া যায়নি — আবার যাচাই করে paste করুন।",
    } as Record<string, string>,
    howTitle: "কীভাবে ব্যবহার করবেন",
    howSteps: [
      {
        title: "১. Secret key নিন",
        body: "যে account-এ 2FA চালু করছেন, সেখানে QR code-এর পাশে “can't scan?” / manual entry-তে base32 secret key দেখায়। QR scan করলে otpauth:// link পাবেন — দুটোই এখানে চলবে।",
      },
      {
        title: "২. এখানে paste করুন",
        body: "Secret বা otpauth:// link paste করে “Code তৈরি করুন” চাপুন। চাইলে নাম দিন, একসাথে অনেক account যোগ করুন — সবই শুধু এই tab-এর memory-তে থাকবে।",
      },
      {
        title: "৩. Code copy করে বসান",
        body: "৬ ডিজিটের code প্রতি ৩০ সেকেন্ডে বদলায়; পাশের ring দেখায় কত সেকেন্ড বাকি। Code-এ tap বা copy বাটনে এক tap-এ copy হবে।",
      },
    ],
    faqTitle: "সাধারণ প্রশ্ন",
    faqs: [
      {
        q: "2FA / TOTP code কী?",
        a: "TOTP (Time-based One-Time Password, RFC 6238) হলো Google Authenticator-এর মতো app-গুলোর পেছনের প্রযুক্তি। Secret key আর বর্তমান সময় মিলিয়ে প্রতি ৩০ সেকেন্ডে একটা নতুন ৬ ডিজিটের code তৈরি হয়, যেটা password-এর পাশাপাশি দ্বিতীয় যাচাই হিসেবে কাজ করে।",
      },
      {
        q: "আমার secret key কি নিরাপদ? Server-এ যায়?",
        a: "না, কোথাও যায় না। এই page-এর code আপনার ব্রাউজারেই secret থেকে code হিসাব করে (WebCrypto HMAC)। Secret server-এ পাঠানো হয় না, localStorage-এ রাখা হয় না, log-ও হয় না। Page refresh বা tab বন্ধ করলেই মুছে যায়।",
      },
      {
        q: "Code মিলছে না কেন?",
        a: "সবচেয়ে সাধারণ কারণ ডিভাইসের ঘড়ি ভুল থাকা — TOTP সময়ের ওপর নির্ভর করে, তাই ফোন/কম্পিউটারের time auto-sync চালু রাখুন। এছাড়া secret পুরোটা ঠিকমতো copy হয়েছে কিনা এবং account-টা ৬ ডিজিট / ৩০ সেকেন্ডের কিনা যাচাই করুন (otpauth link দিলে digits/period/algorithm নিজে নিজে পড়ে নেওয়া হয়)।",
      },
      {
        q: "otpauth:// link কোথায় পাব?",
        a: "Authenticator QR code-এর ভেতরেই এই link থাকে। অনেক service manual setup-এ secret key-ও দেখায়। দুটোর যেকোনো একটা এখানে paste করলেই হবে — link দিলে issuer, account নাম, digits, period সব নিজে নিজে বসে যাবে।",
      },
      {
        q: "একসাথে অনেক account রাখা যাবে?",
        a: "হ্যাঁ, যত খুশি account যোগ করুন — প্রতিটার code আলাদা card-এ countdown সহ দেখাবে। তবে মনে রাখবেন, সব শুধু এই tab-এর memory-তে থাকে; refresh করলে আবার paste করতে হবে। স্থায়ীভাবে রাখতে authenticator app ব্যবহার করুন।",
      },
      {
        q: "৮ ডিজিটের code বা SHA256/SHA512 চলবে?",
        a: "হ্যাঁ। otpauth link-এ digits=8, period বা algorithm=SHA256/SHA512 থাকলে সেভাবেই code তৈরি হবে। শুধু secret key দিলে standard সেটিং (৬ ডিজিট, ৩০ সেকেন্ড, SHA1) ধরা হয় — বেশিরভাগ service এটাই ব্যবহার করে।",
      },
    ],
  },
  en: {
    badge: "Free · No login · 100% in your browser",
    title: "2FA Code Generator — TOTP Authenticator",
    intro:
      "Generate Google Authenticator-style 6-digit 2FA codes right in your browser. Paste a secret key (base32) or an otpauth:// link — a fresh code appears automatically every 30 seconds.",
    nameLabel: "Name (optional)",
    namePlaceholder: "e.g. My Gmail",
    secretLabel: "Secret key or otpauth:// link",
    secretPlaceholder: "JBSWY3DPEHPK3PXP or otpauth://totp/…",
    add: "Generate code",
    paste: "Paste",
    accountsTitle: "Your codes",
    clearAll: "Clear all",
    empty:
      "No account added yet. Paste a secret key above and tap “Generate code” — you can keep several accounts side by side.",
    remove: "Remove",
    nextCode: "Next code",
    counter: "Counter",
    secondsLeft: "seconds left",
    unnamed: "Account",
    securityTitle: "🔒 Your secret stays in your browser",
    securityItems: [
      "The secret key is never sent to a server — codes are computed in your browser (with WebCrypto).",
      "Nothing is stored: not in localStorage, not in logs. Refreshing the page wipes everything.",
      "A secret key is the key to your account — never share it or keep it in screenshots.",
      "For daily use, an authenticator app on your phone (Google/Microsoft Authenticator, Authy) is safer; this tool is for a quick code check.",
    ],
    errors: {
      empty_input: "Paste a secret key or otpauth:// link first.",
      empty_secret: "The secret key is empty — paste it again.",
      invalid_secret_character:
        "The secret contains invalid characters. Base32 secrets only use A–Z and 2–7.",
      invalid_secret_length: "The secret length looks wrong — check the full key was copied.",
      invalid_otpauth_uri: "That otpauth:// link could not be read.",
      unsupported_otp_type: "This OTP link type is not supported (totp/hotp only).",
      missing_secret: "The link has no secret in it.",
      unsupported_algorithm: "Unsupported algorithm (SHA1/SHA256/SHA512 work).",
      invalid_digits: "Unsupported code length (6 or 8 digits).",
      invalid_period: "Invalid period.",
      invalid_counter: "Invalid counter.",
      fallback: "Could not read that secret — check it and paste again.",
    } as Record<string, string>,
    howTitle: "How to use",
    howSteps: [
      {
        title: "1. Get the secret key",
        body: "When enabling 2FA, look for “can't scan?” / manual entry next to the QR code to see the base32 secret key. Scanning the QR gives an otpauth:// link — both work here.",
      },
      {
        title: "2. Paste it here",
        body: "Paste the secret or otpauth:// link and tap “Generate code”. Add a name if you like, and add as many accounts as you need — everything stays only in this tab's memory.",
      },
      {
        title: "3. Copy the code",
        body: "The 6-digit code changes every 30 seconds; the ring shows how many seconds are left. Tap the code or the copy button to copy it in one tap.",
      },
    ],
    faqTitle: "Frequently asked questions",
    faqs: [
      {
        q: "What is a 2FA / TOTP code?",
        a: "TOTP (Time-based One-Time Password, RFC 6238) is the technology behind apps like Google Authenticator. The secret key and the current time combine into a new 6-digit code every 30 seconds, used as a second check alongside your password.",
      },
      {
        q: "Is my secret key safe? Does it go to a server?",
        a: "No, it goes nowhere. This page computes codes from the secret inside your browser (WebCrypto HMAC). The secret is never sent to a server, never kept in localStorage and never logged. Refresh or close the tab and it is gone.",
      },
      {
        q: "Why doesn't my code match?",
        a: "The most common cause is a wrong device clock — TOTP depends on time, so keep automatic time sync on. Also check the full secret was copied correctly and that the account uses 6 digits / 30 seconds (an otpauth link carries digits/period/algorithm automatically).",
      },
      {
        q: "Where do I get an otpauth:// link?",
        a: "It is what authenticator QR codes contain. Many services also show the secret key for manual setup. Paste either one here — with a link, the issuer, account name, digits and period are filled in automatically.",
      },
      {
        q: "Can I keep multiple accounts?",
        a: "Yes, add as many as you like — each code shows in its own card with a countdown. Remember they live only in this tab's memory; after a refresh you paste them again. Use an authenticator app for permanent storage.",
      },
      {
        q: "Do 8-digit codes or SHA256/SHA512 work?",
        a: "Yes. If the otpauth link carries digits=8, a custom period, or algorithm=SHA256/SHA512, the code is generated accordingly. A bare secret key uses the standard settings (6 digits, 30 seconds, SHA1) that most services use.",
      },
    ],
  },
} as const;

function CountdownRing({ progress, seconds, danger }: { progress: number; seconds: number; danger: boolean }) {
  const r = 16;
  const circumference = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex h-11 w-11 flex-none items-center justify-center" aria-hidden>
      <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" strokeWidth="4" style={{ stroke: "var(--xm-border)" }} />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * progress}
          style={{ stroke: danger ? "var(--xm-danger)" : "var(--xm-primary)", transition: "stroke-dashoffset 0.25s linear" }}
        />
      </svg>
      <span
        className="xm-mono absolute text-[13px] font-bold"
        style={{ color: danger ? "var(--xm-danger)" : "var(--xm-muted)" }}
      >
        {seconds}
      </span>
    </span>
  );
}

export default function TwoFactorTool() {
  const { lang, dark, setLang, setDark } = usePrefs();
  const [name, setName] = useState("");
  const [secretInput, setSecretInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const generatedFor = useRef<Record<string, string>>({});
  const secretRef = useRef<HTMLTextAreaElement>(null);

  const t = STRINGS[lang];
  const x = TEXT[lang];



  // Tick for countdown rings; code regeneration is keyed per account below.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  // (Re)generate a code only when its time-step / counter actually changes.
  useEffect(() => {
    let cancelled = false;
    for (const account of accounts) {
      const step =
        account.type === "hotp"
          ? `hotp:${account.counter ?? 0}`
          : `totp:${counterForTime(now, account.period)}`;
      if (generatedFor.current[account.id] === step) continue;
      generatedFor.current[account.id] = step;
      const counter =
        account.type === "hotp" ? (account.counter ?? 0) : counterForTime(now, account.period);
      hotp(decodeBase32(account.secret), counter, {
        digits: account.digits,
        algorithm: account.algorithm,
      })
        .then((code) => {
          if (!cancelled) setCodes((prev) => ({ ...prev, [account.id]: code }));
        })
        .catch(() => {
          /* secret was validated on add; nothing sensible to show here */
        });
    }
    return () => {
      cancelled = true;
    };
  }, [accounts, now]);

  const addAccount = useCallback(() => {
    try {
      const parsed = parseSecretInput(secretInput, name);
      const id =
        globalThis.crypto?.randomUUID?.() ??
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setAccounts((prev) => [{ ...parsed, id }, ...prev]);
      setSecretInput(""); // secret now lives only in the account list (memory)
      setName("");
      setError(null);
    } catch (err) {
      const key = err instanceof Error ? err.message : "";
      setError(x.errors[key] ?? x.errors.fallback);
    }
  }, [secretInput, name, x]);

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setSecretInput(clip.trim());
    } catch {
      secretRef.current?.focus();
    }
  }

  async function copyCode(account: Account) {
    const code = codes[account.id];
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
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
    setCopiedId(account.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  function removeAccount(id: string) {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    setCodes((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    delete generatedFor.current[id];
  }

  function clearAll() {
    setAccounts([]);
    setCodes({});
    generatedFor.current = {};
    setSecretInput("");
    setName("");
    setError(null);
  }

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
        <ToolNav current="/2fa" />
      </div>

      <div className="mb-5 mt-3 lg:max-w-2xl">
        <span className="xm-chip inline-block px-3 py-1 text-xs">{x.badge}</span>
        <h1 className="mb-2 mt-3 text-2xl font-extrabold leading-snug sm:text-3xl lg:text-4xl">{x.title}</h1>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--xm-muted)" }}>
          {x.intro}
        </p>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-5">
      <div className="lg:sticky lg:top-[78px]">

      {/* Add account */}
      <section className="xm-card p-4 sm:p-5" aria-label={x.add}>
        <label className="mb-1 block text-sm font-bold" htmlFor="xm-2fa-name">
          {x.nameLabel}
        </label>
        <input
          id="xm-2fa-name"
          className="xm-input mb-3 w-full px-3 py-2.5 text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={x.namePlaceholder}
          autoComplete="off"
        />
        <label className="mb-1 block text-sm font-bold" htmlFor="xm-2fa-secret">
          {x.secretLabel}
        </label>
        <textarea
          id="xm-2fa-secret"
          ref={secretRef}
          className="xm-input xm-mono w-full px-3 py-2.5 text-[13px] leading-relaxed"
          rows={2}
          value={secretInput}
          onChange={(e) => setSecretInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) addAccount();
          }}
          placeholder={x.secretPlaceholder}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-xl px-3 py-2 text-sm font-semibold"
            style={{ background: "var(--xm-danger-bg)", color: "var(--xm-danger)" }}
          >
            {error}
          </p>
        )}
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={addAccount} className="xm-btn-primary flex-1 px-4 py-3 text-sm sm:text-base">
            {x.add}
          </button>
          <button type="button" onClick={pasteFromClipboard} className="xm-sm-btn px-4">
            {x.paste}
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
          {x.securityItems[0]} {x.securityItems[1]}
        </p>
      </section>
      </div>

      <div className="min-w-0">
      {/* Accounts */}
      <div className="mb-3 mt-7 flex items-center justify-between gap-3 lg:mt-0">
        <h2 className="text-lg font-extrabold">{x.accountsTitle}</h2>
        {accounts.length > 0 && (
          <button type="button" onClick={clearAll} className="xm-sm-btn">
            {x.clearAll}
          </button>
        )}
      </div>

      {accounts.length === 0 ? (
        <p
          className="rounded-[20px] border border-dashed p-5 text-center text-sm leading-relaxed"
          style={{ borderColor: "var(--xm-border)", color: "var(--xm-muted)" }}
        >
          {x.empty}
        </p>
      ) : (
        <ul className="space-y-3">
          {accounts.map((account) => {
            const code = codes[account.id];
            const isTotp = account.type === "totp";
            const remaining = isTotp ? secondsRemaining(now, account.period) : 0;
            const progress = isTotp ? periodProgress(now, account.period) : 0;
            const danger = isTotp && remaining <= 5;
            const heading =
              [account.issuer, account.account].filter(Boolean).join(" · ") || x.unnamed;
            const meta = [
              account.type.toUpperCase(),
              `${account.digits} digits`,
              isTotp ? `${account.period}s` : `${x.counter} ${account.counter ?? 0}`,
              account.algorithm.replace("-", ""),
            ].join(" · ");
            return (
              <li key={account.id} className="xm-card xm-appear overflow-hidden p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-extrabold leading-snug">{heading}</p>
                    <p className="xm-mono mt-0.5 text-[11px]" style={{ color: "var(--xm-muted)" }}>
                      {meta}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAccount(account.id)}
                    className="xm-sm-btn flex-none"
                    aria-label={`${x.remove}: ${heading}`}
                  >
                    ✕
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => copyCode(account)}
                    className="xm-code min-w-0 flex-1 text-left text-4xl font-bold leading-none sm:text-5xl"
                    style={{ color: danger ? "var(--xm-danger)" : "var(--xm-ink)" }}
                    aria-label={code ? `${t.copy}: ${code}` : x.accountsTitle}
                  >
                    {code ? formatCode(code) : "··· ···"}
                  </button>
                  {isTotp ? (
                    <CountdownRing progress={progress} seconds={remaining} danger={danger} />
                  ) : (
                    <button
                      type="button"
                      className="xm-sm-btn flex-none"
                      onClick={() =>
                        setAccounts((prev) =>
                          prev.map((a) =>
                            a.id === account.id ? { ...a, counter: (a.counter ?? 0) + 1 } : a,
                          ),
                        )
                      }
                    >
                      {x.nextCode} →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => copyCode(account)}
                    className="xm-btn-primary flex-none px-4 py-2.5 text-sm"
                  >
                    {copiedId === account.id ? `✓ ${t.copied}` : t.copy}
                  </button>
                </div>

                {isTotp && (
                  <>
                    <div
                      className="mt-3 h-1.5 overflow-hidden rounded-full"
                      style={{ background: "var(--xm-surface2)" }}
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={account.period}
                      aria-valuenow={remaining}
                      aria-label={`${remaining} ${x.secondsLeft}`}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(1 - progress) * 100}%`,
                          background: danger ? "var(--xm-danger)" : "var(--xm-primary)",
                          transition: "width 0.25s linear",
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs" style={{ color: "var(--xm-muted)" }}>
                      {remaining} {x.secondsLeft}
                    </p>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      </div>
      </div>

      {/* Security */}
      <section className="xm-card xm-info mt-7 p-4 sm:p-5 lg:mt-10">
        <h2 className="mb-2 text-base font-extrabold">{x.securityTitle}</h2>
        <ul className="grid gap-2 lg:grid-cols-2 lg:gap-x-6">
          {x.securityItems.map((item) => (
            <li key={item} className="flex gap-2 text-sm leading-relaxed">
              <span style={{ color: "var(--xm-primary)" }} aria-hidden>
                ✓
              </span>
              <span style={{ color: "var(--xm-muted)" }}>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* How to */}
      <h2 className="mb-3 mt-8 text-lg font-extrabold lg:mt-12">{x.howTitle}</h2>
      <div className="grid gap-3 lg:grid-cols-3">
        {x.howSteps.map((step) => (
          <section key={step.title} className="xm-card xm-info p-4 sm:p-5">
            <h3 className="mb-1 text-base font-extrabold">{step.title}</h3>
            <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
              {step.body}
            </p>
          </section>
        ))}
      </div>

      {/* FAQ */}
      <h2 className="mb-3 mt-8 text-lg font-extrabold lg:mt-12">{x.faqTitle}</h2>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {x.faqs.map((faq) => (
          <details key={faq.q} className="xm-card xm-info p-4 sm:p-5">
            <summary className="cursor-pointer text-sm font-extrabold sm:text-base">{faq.q}</summary>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
              {faq.a}
            </p>
          </details>
        ))}
      </div>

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
        <p className="mx-auto max-w-md text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
          © {new Date().getFullYear()} XolveMail · {t.footerNote}
        </p>
      </footer>
    </main>
  );
}
