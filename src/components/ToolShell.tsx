"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import { TOOLS, type LocalizedText, type ToolHref } from "@/lib/tools";
import { usePrefs } from "@/lib/use-prefs";
import ToolNav, { MobileBottomNav, SettingsMenu } from "@/components/ToolNav";
import { LogoMark } from "@/components/Logo";

export interface ToolShellHow {
  title: LocalizedText;
  steps: Array<{ title: LocalizedText; body: LocalizedText }>;
}

export interface ToolShellFaq {
  title?: LocalizedText;
  items: Array<{ q: LocalizedText; a: LocalizedText }>;
}

export interface ToolShellProps {
  /** Registry href of this tool — drives nav active states. */
  current: ToolHref;
  badge: LocalizedText;
  title: LocalizedText;
  intro: LocalizedText;
  /** Optional honest-scope note shown under the intro. */
  note?: LocalizedText;
  how?: ToolShellHow;
  faq?: ToolShellFaq;
  disclaimer?: LocalizedText;
  /**
   * Tool UI. Pass a render prop to receive the active language, e.g.
   * `{({ lang }) => <MyTool lang={lang} />}` — or plain children if
   * the tool reads usePrefs itself.
   */
  children: ReactNode | ((ctx: { lang: Lang }) => ReactNode);
}

/**
 * Shared page shell for tool pages: sticky header (logo, desktop nav,
 * lang/theme/gear), hero, tool content, optional how/FAQ sections,
 * footer with all tool links, and the mobile bottom bar.
 * Existing pages (Dashboard, TempMail) keep their
 * own shells; new tools use this.
 */
export default function ToolShell({
  current,
  badge,
  title,
  intro,
  note,
  how,
  faq,
  disclaimer,
  children,
}: ToolShellProps) {
  const { lang, dark, setLang, setDark } = usePrefs();
  const t = STRINGS[lang];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-[calc(156px+env(safe-area-inset-bottom))] lg:max-w-6xl lg:px-6 lg:pb-14">
      <header className="xm-header -mx-4 mb-2 px-4 lg:-mx-6 lg:mb-3 lg:px-6">
        <div className="mx-auto flex h-[62px] max-w-3xl items-center justify-between gap-3 lg:h-[52px] lg:max-w-6xl">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <LogoMark size={38} />
            <span className="min-w-0">
              <span className="xm-mono block truncate text-lg font-bold leading-tight">
                CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span>{" "}
                <span className="xm-cursor-blink" aria-hidden />
              </span>
              <span
                className="block truncate text-xs sm:text-sm"
                style={{ color: "var(--xm-muted)" }}
              >
                {t.tagline}
              </span>
            </span>
          </Link>
          <ToolNav current={current} lang={lang} />
          <div className="flex flex-none items-center gap-2">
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

      <div className="lg:max-w-2xl">
        <div className="mt-1 hidden sm:block lg:mt-1">
          <span className="xm-chip inline-block px-3 py-1 text-xs">{badge[lang]}</span>
        </div>
        <h1 className="mb-1 mt-1.5 text-[19px] font-extrabold leading-snug sm:text-3xl lg:mb-1 lg:mt-2 lg:text-[28px] lg:leading-tight">
          {title[lang]}
        </h1>
        <p
          className="mb-2.5 line-clamp-2 text-[13px] leading-relaxed sm:line-clamp-none sm:text-base lg:mb-3 lg:text-[15px]"
          style={{ color: "var(--xm-muted)" }}
        >
          {intro[lang]}
        </p>
        {note && (
          <p className="-mt-1 mb-2.5 line-clamp-1 text-xs sm:line-clamp-none lg:mb-4" style={{ color: "var(--xm-muted)" }}>
            {note[lang]}
          </p>
        )}
      </div>

      {typeof children === "function" ? children({ lang }) : children}

      {how && (
        <section className="mt-8">
          <h2 className="mb-4 text-[22px] font-extrabold tracking-tight sm:text-2xl">
            {how.title[lang]}
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {how.steps.map((step) => (
              <div key={step.title.en} className="xm-card p-4">
                <h3 className="mb-1.5 text-sm font-bold">{step.title[lang]}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
                  {step.body[lang]}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {faq && (
        <section className="mt-8">
          <h2 className="mb-4 text-[22px] font-extrabold tracking-tight sm:text-2xl">
            {(faq.title ?? { bn: "সাধারণ প্রশ্ন", en: "Frequently asked questions" })[lang]}
          </h2>
          <div className="grid items-start gap-2.5 lg:grid-cols-2">
            {faq.items.map((item) => (
              <details key={item.q.en} className="xm-card px-4 py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
                  {item.q[lang]}
                  <span
                    className="xm-mono text-lg leading-none"
                    style={{ color: "var(--xm-primary)" }}
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: "var(--xm-muted)" }}
                >
                  {item.a[lang]}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {disclaimer && (
        <p className="mt-6 text-center text-xs" style={{ color: "var(--xm-muted)" }}>
          {disclaimer[lang]}
        </p>
      )}

      <footer
        className="mt-10 border-t pt-5 text-center"
        style={{ borderColor: "var(--xm-border)" }}
      >
        <nav
          className="mb-3 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm font-semibold"
          aria-label="Tools"
        >
          {TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              aria-current={tool.href === current ? "page" : undefined}
              style={
                tool.href === current ? { color: "var(--xm-primary)" } : undefined
              }
            >
              {tool.name[lang]}
            </Link>
          ))}
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/terms">{t.terms}</Link>
        </nav>
        <p className="flex items-center justify-center gap-2 text-sm font-bold">
          <LogoMark size={24} />
          <span>CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span> — by{" "}
          <a
            href="https://xolvekart.netlify.app"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "var(--xm-primary)" }}
          >
            XolveKart
          </a></span>
        </p>
        <p
          suppressHydrationWarning
          className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed"
          style={{ color: "var(--xm-muted)" }}
        >
          © {new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "Asia/Dhaka" }).format(new Date())} CodeByXolve · {t.footerNote}
        </p>
      </footer>

      <MobileBottomNav current={current} lang={lang} />
    </main>
  );
}

interface ShellCopyShape {
  badge: string;
  title: string;
  intro: string;
  note?: string;
  howTitle: string;
  how: ReadonlyArray<{ title: string; body: string }>;
  faqs: ReadonlyArray<{ q: string; a: string }>;
  disclaimer?: string;
}

/** Build ToolShell props from a component's bn/en COPY objects. */
export function toolShellCopy(bn: ShellCopyShape, en: ShellCopyShape) {
  return {
    badge: { bn: bn.badge, en: en.badge },
    title: { bn: bn.title, en: en.title },
    intro: { bn: bn.intro, en: en.intro },
    note:
      bn.note && en.note ? { bn: bn.note, en: en.note } : undefined,
    how: {
      title: { bn: bn.howTitle, en: en.howTitle },
      steps: bn.how.map((step, i) => ({
        title: { bn: step.title, en: en.how[i].title },
        body: { bn: step.body, en: en.how[i].body },
      })),
    },
    faq: {
      items: bn.faqs.map((faq, i) => ({
        q: { bn: faq.q, en: en.faqs[i].q },
        a: { bn: faq.a, en: en.faqs[i].a },
      })),
    },
    disclaimer:
      bn.disclaimer && en.disclaimer
        ? { bn: bn.disclaimer, en: en.disclaimer }
        : undefined,
  };
}
