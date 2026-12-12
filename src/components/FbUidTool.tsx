"use client";

import Link from "next/link";
import ToolNav from "@/components/ToolNav";
import { useEffect, useRef, useState } from "react";
import { extractFbUid, fbProfileUrl, type FbUidResult, type FbUidSource } from "@/lib/fb-uid";
import { STRINGS, type Lang } from "@/lib/i18n";
import { usePrefs } from "@/lib/use-prefs";

const EXAMPLES = [
  "https://www.facebook.com/profile.php?id=100012345678901",
  "https://www.facebook.com/people/Rahim-Uddin/100012345678901",
  "https://www.facebook.com/some.name",
];

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · ব্রাউজারেই হয়",
    title: "Facebook UID বের করুন",
    intro:
      "Profile link paste করলেই তার ভেতরে থাকা numeric UID (User ID) বের করে দেওয়া হবে। সবকিছু আপনার ব্রাউজারেই হয় — Facebook-এ login লাগে না, কোনো তথ্য server-এ যায় না।",
    pasteLabel: "Profile link বা UID paste করুন",
    placeholder:
      "যেমন: https://www.facebook.com/profile.php?id=100012345678901\nঅথবা শুধু UID: 100012345678901",
    extract: "UID বের করুন",
    exampleLabel: "উদাহরণ:",
    uidFound: "UID পাওয়া গেছে",
    rawValid: "UID-এর format ঠিক আছে (৫–২০ digit)",
    rawNote:
      "শুধু format যাচাই করা হয়েছে — এই UID-তে সত্যিই account আছে কিনা এখান থেকে যাচাই করা হয় না। “Profile খুলুন” চাপলেই Facebook-এ দেখতে পাবেন।",
    sourceLabel: "যেখান থেকে পাওয়া গেছে",
    openProfile: "Profile খুলুন ↗",
    usernameTitle: "এটা username link — এতে UID নেই",
    usernameBody:
      "username link থেকে direct UID পাওয়া যায় না, কারণ link-এর ভেতরেই numeric ID-টা থাকে না। আমরা Facebook-এ login বা scrape করে ভুয়া/অনুমান করা UID দিই না। ID-সহ profile link লাগবে — নিচেরভাবে সংগ্রহ করে আবার paste করুন:",
    usernameSteps: [
      "ওই profile-টা Facebook app/browser-এ খুলুন।",
      "Profile-এর “…” (আরো অপশন) মেনু থেকে “Copy link” / “Share profile” চাপুন — অনেক সময় ID-সহ link আসে (profile.php?id=… অথবা people/Name/… আকারে)।",
      "অথবা profile picture/cover photo খুলে সেই photo link-টা copy করুন — তাতে owner ID থাকলে এখানেই বের হয়ে আসবে।",
      "সেই link-টা এখানে paste করে আবার “UID বের করুন” চাপুন।",
    ],
    errors: {
      empty: "আগে profile link বা UID paste করুন।",
      raw_too_short: "UID খুব ছোট — Facebook UID কমপক্ষে ৫ digit হয়। ঠিকমতো copy হয়েছে কিনা দেখুন।",
      raw_too_long: "UID খুব বড় — Facebook UID সর্বোচ্চ ২০ digit হয়। বাড়তি সংখ্যা বাদ দিয়ে আবার দিন।",
      invalid_uid_length:
        "Link-এ পাওয়া সংখ্যাটা UID-এর মতো নয় (৫–২০ digit হতে হয়, ০ দিয়ে শুরু হয় না)। Link-টা পুরোপুরি copy করে আবার চেষ্টা করুন।",
      media_id_only:
        "এই link-এ শুধু photo/video-এর নিজের ID আছে, মালিকের UID নেই — তাই সেটাকে UID বলে চালানো যাবে না। Profile link অথবা owner ID-সহ link দিন।",
      not_found:
        "এই লেখা/link-এ কোনো Facebook UID পাওয়া যায়নি। Profile link (profile.php?id=… / people/Name/…) অথবা শুধু numeric UID paste করুন।",
    },
    sources: {
      "profile-id-param": "profile.php?id= link থেকে",
      "people-url": "people/Name/UID link থেকে",
      "numeric-path": "numeric profile link থেকে",
      "page-url": "pages/Name/ID link থেকে (Page ID)",
      "group-user-url": "group member link থেকে",
      "story-owner-id": "post link-এর owner ID থেকে",
      "owner-id-param": "link-এর owner ID থেকে",
      "photo-set-owner": "photo link-এর owner ID থেকে",
      "labeled-text": "লেখায় থাকা UID থেকে",
      "raw-uid": "আপনার দেওয়া UID",
    } satisfies Record<FbUidSource, string>,
    howTitle: "কীভাবে ব্যবহার করবেন",
    howSteps: [
      {
        title: "১. Link paste করুন",
        body: "Facebook profile link, post/photo link (owner ID থাকলে) অথবা শুধু numeric UID — যেকোনোটা paste করুন। আশেপাশে অন্য লেখা থাকলেও চলবে।",
      },
      {
        title: "২. “UID বের করুন” চাপুন",
        body: "Link-এর ভেতরে numeric ID থাকলে সাথে সাথে বের করে দেখানো হবে। Username-only link হলে সেটাও সৎভাবে জানিয়ে দেওয়া হবে — অনুমান করা UID কখনোই নয়।",
      },
      {
        title: "৩. Copy করুন বা profile খুলুন",
        body: "এক tap-এ UID copy করুন, অথবা “Profile খুলুন” দিয়ে সরাসরি ওই profile-এ যান।",
      },
    ],
    formatsTitle: "যেসব link চলবে",
    formats: [
      "facebook.com/profile.php?id=100012345678901",
      "m.facebook.com/profile.php?id=100012345678901",
      "facebook.com/people/Rahim-Uddin/100012345678901",
      "facebook.com/100012345678901  ·  fb.com/100012345678901",
      "Post/photo link যাতে owner ID আছে (id= / owner_id= / set=…)",
      "শুধু numeric UID (৫–২০ digit) — format যাচাইয়ের জন্য",
    ],
    faqTitle: "সাধারণ প্রশ্ন",
    faqs: [
      {
        q: "Username link (facebook.com/some.name) থেকে UID পাওয়া যায় না কেন?",
        a: "ওই link-এর ভেতরে numeric UID-টাই থাকে না — শুধু username থাকে। UID জানতে হলে হয় Facebook-এ login/scrape করতে হয়, নয়তো ID-সহ link লাগে। আমরা login/scrape করি না এবং অনুমান করে ভুয়া UID-ও দিই না, তাই ID-সহ profile link সংগ্রহের ধাপগুলো দেখিয়ে দিই।",
      },
      {
        q: "Facebook login লাগবে? আমার তথ্য কোথাও যায়?",
        a: "না। পুরো কাজটা আপনার ব্রাউজারেই হয় — paste করা link কোনো server-এ পাঠানো হয় না, সংরক্ষণও করা হয় না।",
      },
      {
        q: "Photo বা video link দিলে কী হবে?",
        a: "Photo/video link-এ owner ID স্পষ্টভাবে থাকলে (যেমন post link-এর id=, photo-র set= owner অংশ) সেটা বের করে দেওয়া হবে। শুধু photo/video-এর নিজের ID (fbid= / v=) থাকলে সেটাকে UID বলে চালানো হবে না — সৎভাবে জানিয়ে দেওয়া হবে।",
      },
      {
        q: "শুধু UID দিলে “format ঠিক আছে” মানে কী?",
        a: "মানে সংখ্যাটা Facebook UID-এর আকারের (৫–২০ digit)। ওই UID-তে সত্যিই account আছে কিনা তা এখান থেকে যাচাই করা হয় না — “Profile খুলুন” চাপলেই Facebook-এ দেখতে পাবেন।",
      },
      {
        q: "UID দিয়ে কী করা যায়?",
        a: "UID হলো profile/page-এর স্থায়ী numeric পরিচয় — username বদলালেও UID বদলায় না। profile.php?id=UID link দিয়ে সরাসরি ওই profile খোলা যায়, আর বিভিন্ন tool/service-এ account চেনাতে UID লাগে।",
      },
    ],
    disclaimer:
      "XolveMail Facebook/Meta-এর সাথে যুক্ত নয়। শুধু নিজের বা অনুমতিপ্রাপ্ত profile-এর link ব্যবহার করুন।",
  },
  en: {
    badge: "Free · No login · Runs in your browser",
    title: "Find a Facebook UID",
    intro:
      "Paste a profile link and the numeric UID (User ID) inside it is extracted for you. Everything happens in your browser — no Facebook login, and nothing is sent to a server.",
    pasteLabel: "Paste a profile link or UID",
    placeholder:
      "e.g. https://www.facebook.com/profile.php?id=100012345678901\nor just the UID: 100012345678901",
    extract: "Extract UID",
    exampleLabel: "Examples:",
    uidFound: "UID found",
    rawValid: "UID format looks valid (5–20 digits)",
    rawNote:
      "Only the format was checked — whether an account really exists for this UID is not verified here. Tap “Open profile” to see it on Facebook.",
    sourceLabel: "Found in",
    openProfile: "Open profile ↗",
    usernameTitle: "This is a username link — it contains no UID",
    usernameBody:
      "A username link cannot give a UID directly, because the numeric ID simply is not inside the link. We do not log in to or scrape Facebook, and we never show a guessed UID. You need an ID-bearing profile link — get one like this and paste it again:",
    usernameSteps: [
      "Open that profile in the Facebook app or browser.",
      "From the profile's “…” (more options) menu, tap “Copy link” / “Share profile” — it often produces an ID-bearing link (profile.php?id=… or people/Name/…).",
      "Or open the profile picture/cover photo and copy that photo link — if it carries the owner ID, it will be extracted here.",
      "Paste that link here and tap “Extract UID” again.",
    ],
    errors: {
      empty: "Paste a profile link or UID first.",
      raw_too_short: "That UID is too short — a Facebook UID is at least 5 digits. Check that it copied fully.",
      raw_too_long: "That UID is too long — a Facebook UID is at most 20 digits. Remove the extra digits and try again.",
      invalid_uid_length:
        "The number in that link does not look like a UID (5–20 digits, never starting with 0). Copy the full link and try again.",
      media_id_only:
        "This link only contains the photo/video's own ID, not the owner's UID — so it cannot be presented as a UID. Paste a profile link or a link that carries the owner ID.",
      not_found:
        "No Facebook UID was found in that text/link. Paste a profile link (profile.php?id=… / people/Name/…) or just the numeric UID.",
    },
    sources: {
      "profile-id-param": "profile.php?id= link",
      "people-url": "people/Name/UID link",
      "numeric-path": "numeric profile link",
      "page-url": "pages/Name/ID link (Page ID)",
      "group-user-url": "group member link",
      "story-owner-id": "post link owner ID",
      "owner-id-param": "link owner ID",
      "photo-set-owner": "photo link owner ID",
      "labeled-text": "UID in the pasted text",
      "raw-uid": "the UID you entered",
    } satisfies Record<FbUidSource, string>,
    howTitle: "How to use",
    howSteps: [
      {
        title: "1. Paste the link",
        body: "A Facebook profile link, a post/photo link that carries the owner ID, or just the numeric UID — any of them works, even with other text around it.",
      },
      {
        title: "2. Tap “Extract UID”",
        body: "If the link contains a numeric ID it is shown instantly. A username-only link is reported honestly — never a guessed UID.",
      },
      {
        title: "3. Copy it or open the profile",
        body: "Copy the UID with one tap, or use “Open profile” to go straight to that profile.",
      },
    ],
    formatsTitle: "Supported links",
    formats: [
      "facebook.com/profile.php?id=100012345678901",
      "m.facebook.com/profile.php?id=100012345678901",
      "facebook.com/people/Rahim-Uddin/100012345678901",
      "facebook.com/100012345678901  ·  fb.com/100012345678901",
      "Post/photo links carrying an owner ID (id= / owner_id= / set=…)",
      "A bare numeric UID (5–20 digits) — for format checking",
    ],
    faqTitle: "Frequently asked questions",
    faqs: [
      {
        q: "Why can't a username link (facebook.com/some.name) give a UID?",
        a: "That link does not contain the numeric UID at all — only the username. Getting the UID would require logging in to or scraping Facebook, or an ID-bearing link. We do neither login nor scraping and never show a guessed UID, so we show you the steps to get an ID-bearing profile link instead.",
      },
      {
        q: "Do I need a Facebook login? Is my data sent anywhere?",
        a: "No. The whole thing runs in your browser — the pasted link is never sent to a server and never stored.",
      },
      {
        q: "What happens with a photo or video link?",
        a: "If the link clearly carries the owner ID (a post link's id=, a photo's set= owner part), it is extracted. If it only has the photo/video's own ID (fbid= / v=), that is never passed off as a UID — you are told honestly.",
      },
      {
        q: "What does “format looks valid” mean for a bare UID?",
        a: "It means the number has the shape of a Facebook UID (5–20 digits). Whether an account really exists for it is not verified here — tap “Open profile” to check on Facebook.",
      },
      {
        q: "What is a UID used for?",
        a: "A UID is the permanent numeric identity of a profile/page — it stays the same even if the username changes. A profile.php?id=UID link opens that profile directly, and many tools/services identify accounts by UID.",
      },
    ],
    disclaimer:
      "XolveMail is not affiliated with Facebook/Meta. Only use links to profiles you own or are authorized to look up.",
  },
} as const;

export default function FbUidTool() {
  const { lang, dark, setLang, setDark } = usePrefs();
  const [input, setInput] = useState("");
  const [result, setResult] = useState<FbUidResult | null>(null);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const t = STRINGS[lang];
  const c = COPY[lang];




  function runExtract(value: string) {
    setResult(extractFbUid(value));
    setCopied(false);
  }

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setInput(clip);
        runExtract(clip);
      }
    } catch {
      textareaRef.current?.focus();
    }
  }

  async function copyUid(uid: string) {
    try {
      await navigator.clipboard.writeText(uid);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = uid;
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
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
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
              onClick={() => {
                const next = lang === "bn" ? "en" : "bn";
                setLang(next);
              }}
              className="xm-sm-btn xm-mono"
              aria-label={t.language}
            >
              {lang === "bn" ? "EN" : "বাং"}
            </button>
            <button
              type="button"
              onClick={() => {
                setDark(!dark);
              }}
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
        <ToolNav current="/fb-uid" />
      </div>

      <div className="lg:max-w-2xl">
        <div className="mt-3">
          <span className="xm-chip inline-block px-3 py-1 text-xs">{c.badge}</span>
        </div>
        <h1 className="mb-2 mt-3 text-2xl font-extrabold sm:text-3xl lg:text-4xl">{c.title}</h1>
        <p className="mb-6 text-sm leading-relaxed sm:text-base" style={{ color: "var(--xm-muted)" }}>
          {c.intro}
        </p>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-5">
      <section className="xm-card overflow-hidden">
        <div className="xm-console-bar">
          <span className="xm-dot xm-dot-r" aria-hidden />
          <span className="xm-dot xm-dot-y" aria-hidden />
          <span className="xm-dot xm-dot-g" aria-hidden />
          <span className="ml-1">fb-uid — facebook profile link → uid</span>
        </div>
        <div className="p-4 sm:p-5">
          <label htmlFor="fb-uid-input" className="mb-2 block text-sm font-bold">
            {c.pasteLabel}
          </label>
          <textarea
            id="fb-uid-input"
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                runExtract(input);
              }
            }}
            placeholder={c.placeholder}
            rows={3}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="xm-input xm-mono w-full resize-y p-3 text-[13px] leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => runExtract(input)}
              className="xm-btn-primary px-5 py-2.5 text-sm"
            >
              {c.extract}
            </button>
            <button type="button" onClick={pasteFromClipboard} className="xm-sm-btn">
              {t.paste}
            </button>
            <button
              type="button"
              onClick={() => {
                setInput("");
                setResult(null);
                textareaRef.current?.focus();
              }}
              className="xm-sm-btn"
            >
              {t.clear}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs" style={{ color: "var(--xm-muted)" }}>
            <span>{c.exampleLabel}</span>
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="xm-chip xm-mono max-w-full truncate px-2.5 py-1 text-[11px]"
                onClick={() => {
                  setInput(example);
                  runExtract(example);
                }}
              >
                {example.replace("https://www.", "")}
              </button>
            ))}
          </div>

        </div>
      </section>

      <aside className="xm-side-panel lg:sticky lg:top-[78px]" aria-label={c.title}>
          <div aria-live="polite">
            {!result && (
              <div className="hidden lg:block">
                <p className="xm-mono text-3xl" style={{ color: "var(--xm-primary)" }} aria-hidden>
                  ◎
                </p>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                  {c.pasteLabel}
                </p>
              </div>
            )}
            {result?.kind === "uid" && (
              <div
                className="xm-appear mt-4 rounded-2xl p-4 sm:p-5 lg:mt-0"
                style={{ background: "var(--xm-soft)", border: "1px solid var(--xm-border)" }}
              >
                <p className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--xm-primary)" }}>
                  {result.source === "raw-uid" ? c.rawValid : c.uidFound}
                </p>
                <p className="xm-code mt-1 break-all text-[24px] font-extrabold leading-tight tracking-[0.08em] sm:text-4xl">{result.uid}</p>
                <p className="mt-1 text-xs" style={{ color: "var(--xm-muted)" }}>
                  {c.sourceLabel}: {c.sources[result.source]}
                </p>
                {result.source === "raw-uid" && (
                  <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                    {c.rawNote}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyUid(result.uid)}
                    className="xm-btn-primary px-4 py-2 text-sm"
                  >
                    {copied ? t.copied : `${t.copy} UID`}
                  </button>
                  <a
                    href={fbProfileUrl(result.uid)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="xm-sm-btn inline-flex items-center px-4 py-2 text-sm font-bold"
                  >
                    {c.openProfile}
                  </a>
                </div>
              </div>
            )}

            {result?.kind === "username" && (
              <div
                className="xm-appear mt-4 rounded-2xl p-4 sm:p-5 lg:mt-0"
                style={{ background: "var(--xm-warn-bg)", border: "1px solid var(--xm-border)" }}
              >
                <p className="text-sm font-extrabold" style={{ color: "var(--xm-warn-ink)" }}>
                  {c.usernameTitle}
                </p>
                <p className="xm-mono mt-1 break-all text-base font-bold">@{result.username}</p>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                  {c.usernameBody}
                </p>
                <ol className="mt-3 space-y-2">
                  {c.usernameSteps.map((step, i) => (
                    <li key={step} className="flex gap-2 text-sm leading-relaxed">
                      <span className="font-extrabold" style={{ color: "var(--xm-primary)" }} aria-hidden>
                        {i + 1}.
                      </span>
                      <span style={{ color: "var(--xm-muted)" }}>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {result?.kind === "invalid" && (
              <div
                className="xm-appear mt-4 rounded-2xl p-4 text-sm leading-relaxed sm:p-5 lg:mt-0"
                style={{
                  background: "var(--xm-danger-bg)",
                  border: "1px solid var(--xm-border)",
                  color: "var(--xm-danger)",
                }}
                role="alert"
              >
                {c.errors[result.reason]}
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

      <section className="xm-card xm-info mt-3 p-4 sm:p-5">
        <h2 className="mb-2 text-base font-extrabold">{c.formatsTitle}</h2>
        <ul className="space-y-2">
          {c.formats.map((format) => (
            <li key={format} className="flex gap-2 text-sm leading-relaxed">
              <span style={{ color: "var(--xm-primary)" }} aria-hidden>
                ✓
              </span>
              <span className="xm-mono break-all text-[12.5px]" style={{ color: "var(--xm-muted)" }}>
                {format}
              </span>
            </li>
          ))}
        </ul>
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
        <p className="mx-auto max-w-md text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
          © {new Date().getFullYear()} XolveMail · {c.disclaimer}
        </p>
      </footer>
    </main>
  );
}
