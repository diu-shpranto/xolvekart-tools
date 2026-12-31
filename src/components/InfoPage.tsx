"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { usePrefs } from "@/lib/use-prefs";
import { MobileBottomNav, SettingsMenu } from "@/components/ToolNav";
import { LogoMark } from "@/components/Logo";

export interface InfoSection {
  heading: string;
  body?: string;
  bullets?: string[];
  code?: string;
}

export interface InfoContent {
  title: string;
  intro: string;
  sections: InfoSection[];
}

/** Shared shell for /privacy, /terms, /docs with BN/EN toggle. */
export default function InfoPage({ bn, en }: { bn: InfoContent; en: InfoContent }) {
  const { lang, dark, setLang, setDark } = usePrefs();
  const t = STRINGS[lang];
  const content = lang === "bn" ? bn : en;



  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-[calc(156px+env(safe-area-inset-bottom))] lg:pb-14">
      <header className="xm-header -mx-4 mb-5 px-4"><div className="mx-auto flex h-[62px] max-w-3xl items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3">
          <LogoMark size={38} />
          <span>
            <span className="xm-mono block text-lg font-bold leading-tight">
              CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span>{" "}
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
          <SettingsMenu lang={lang} dark={dark} setLang={setLang} setDark={setDark} />
        </div>
        </div>
      </header>

      <Link href="/" className="text-sm font-bold" style={{ color: "var(--xm-primary)" }}>
        {t.backHome}
      </Link>

      <h1 className="mb-2 mt-3 text-2xl font-extrabold sm:text-3xl">{content.title}</h1>
      <p className="mb-6 text-sm leading-relaxed sm:text-base" style={{ color: "var(--xm-muted)" }}>
        {content.intro}
      </p>

      <div className="space-y-3">
        {content.sections.map((section) => (
          <section key={section.heading} className="xm-card xm-info p-4 sm:p-5">
            <h2 className="mb-2 text-base font-extrabold">{section.heading}</h2>
            {section.body && (
              <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                {section.body}
              </p>
            )}
            {section.bullets && (
              <ul className="mt-1 space-y-2">
                {section.bullets.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed">
                    <span style={{ color: "var(--xm-primary)" }} aria-hidden>
                      ✓
                    </span>
                    <span style={{ color: "var(--xm-muted)" }}>{item}</span>
                  </li>
                ))}
              </ul>
            )}
            {section.code && (
              <pre
                className="xm-log mt-3 !max-h-none overflow-x-auto rounded-xl !p-4 !text-[12.5px]"
                style={{ border: "1px solid var(--xm-border)" }}
              >
                {section.code}
              </pre>
            )}
          </section>
        ))}
      </div>

      <footer className="mt-10 border-t pt-5 text-center" style={{ borderColor: "var(--xm-border)" }}>
        <nav className="mb-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold" aria-label="Footer">
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/terms">{t.terms}</Link>
          <a href="mailto:xolvekart@gmail.com?subject=CodeByXolve%20abuse%20report">{t.abuseReport}</a>
        </nav>
        <p className="mb-1 flex items-center justify-center gap-2 text-sm font-bold">
          <LogoMark size={24} />
          <span>CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span> — by{" "}
          <a href="https://xolvekart.netlify.app" target="_blank" rel="noopener noreferrer" style={{ color: "var(--xm-primary)" }}>
            XolveKart
          </a></span>
        </p>
        <p suppressHydrationWarning className="mx-auto max-w-md text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
          © {new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "Asia/Dhaka" }).format(new Date())} CodeByXolve · {t.footerNote}
        </p>
      </footer>
      <MobileBottomNav current={null} lang={lang} />
    </main>
  );
}
