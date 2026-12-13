"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";
import {
  ALL_TOOLS_LABEL,
  GROUP_LABELS,
  GROUP_ORDER,
  MAIN_TOOLS,
  MORE_LABEL,
  PROMINENT_TOOLS,
  isMainTool,
  toolsByGroup,
  type Tool,
  type ToolHref,
} from "@/lib/tools";

export type { ToolHref };

function ToolCardLink({
  tool,
  lang,
  active,
  prominent = false,
  onNavigate,
}: {
  tool: Tool;
  lang: Lang;
  active: boolean;
  prominent?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={tool.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-start gap-3 rounded-2xl border text-left transition-colors ${
        prominent ? "p-4" : "p-3"
      }`}
      style={{
        background: prominent ? "var(--xm-soft)" : "var(--xm-surface2)",
        borderColor: active ? "var(--xm-primary)" : "var(--xm-border)",
        boxShadow: active ? "0 0 0 1px var(--xm-primary)" : undefined,
      }}
    >
      <span
        aria-hidden
        className={`xm-mono flex flex-none items-center justify-center rounded-xl font-bold ${
          prominent ? "h-11 w-11 text-lg" : "h-9 w-9 text-[15px]"
        }`}
        style={{ background: "var(--xm-card)", color: "var(--xm-primary)" }}
      >
        {tool.icon}
      </span>
      <span className="min-w-0">
        <span className={`block font-bold leading-tight ${prominent ? "text-[15px]" : "text-sm"}`}>
          {tool.name[lang]}
          {active && (
            <span className="ml-1.5 text-xs" style={{ color: "var(--xm-primary)" }}>
              ●
            </span>
          )}
        </span>
        <span
          className="mt-0.5 block text-xs leading-snug"
          style={{ color: "var(--xm-muted)" }}
        >
          {tool.desc[lang]}
        </span>
      </span>
    </Link>
  );
}

/**
 * Desktop tool buttons — main 3 top-left in the header, right after the
 * logo, plus a More dropdown panel with the remaining tools grouped.
 * Hidden below lg (the mobile bottom bar covers navigation there).
 */
export default function ToolNav({
  current,
  lang = "bn",
}: {
  current: ToolHref | null;
  lang?: Lang;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const moreActive = current !== null && !isMainTool(current);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pillStyle = (active: boolean): React.CSSProperties =>
    active
      ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
      : {
          background: "var(--xm-card)",
          color: "var(--xm-muted)",
          border: "1px solid var(--xm-border)",
        };

  return (
    <nav aria-label="Tools" className="hidden flex-wrap items-center gap-1.5 lg:flex">
      {MAIN_TOOLS.map((tool) => {
        const active = tool.href === current;
        return (
          <Link
            key={tool.href}
            href={tool.href}
            aria-current={active ? "page" : undefined}
            className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors"
            style={pillStyle(active)}
          >
            <span aria-hidden>{tool.icon}</span> {tool.name[lang]}
          </Link>
        );
      })}
      <div className="relative" ref={wrapRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors"
          style={pillStyle(moreActive || open)}
        >
          {MORE_LABEL[lang]} <span aria-hidden>{open ? "▴" : "▾"}</span>
        </button>
        {open && (
          <div
            role="menu"
            aria-label={ALL_TOOLS_LABEL[lang]}
            className="xm-card xm-appear absolute right-0 top-[calc(100%+10px)] z-50 w-[540px] max-w-[90vw] p-4"
            style={{ boxShadow: "0 20px 48px rgba(4, 20, 13, 0.24)" }}
          >
            {GROUP_ORDER.filter((g) => g !== "main").map((group) => (
              <div key={group} className="mb-3 last:mb-0">
                <p
                  className="xm-mono mb-2 text-[11px] font-bold uppercase tracking-[0.08em]"
                  style={{ color: "var(--xm-muted)" }}
                >
                  {GROUP_LABELS[group][lang]}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {toolsByGroup(group).map((tool) => (
                    <ToolCardLink
                      key={tool.href}
                      tool={tool}
                      lang={lang}
                      active={tool.href === current}
                      onNavigate={() => setOpen(false)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}

/**
 * Mobile bottom bar — the 3 main tools plus আরো/More, which opens a
 * bottom sheet grid of all tools grouped, main two prominent.
 */
export function MobileBottomNav({
  current,
  lang,
}: {
  current: ToolHref | null;
  lang: Lang;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const moreActive = current !== null && !isMainTool(current);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [sheetOpen]);

  const itemClass =
    "relative flex min-w-0 flex-col items-center gap-0.5 px-0.5 py-2 text-[10.5px] font-semibold leading-tight";
  const activeBar = (
    <span
      className="absolute -top-px h-[3px] w-7 rounded-full"
      style={{ background: "var(--xm-primary)", boxShadow: "0 0 12px var(--xm-primary)" }}
      aria-hidden
    />
  );

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md lg:hidden"
        style={{
          background: "color-mix(in srgb, var(--xm-card) 92%, transparent)",
          borderColor: "var(--xm-border)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        aria-label="Tools"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {MAIN_TOOLS.map((tool) => {
            const active = tool.href === current;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                aria-current={active ? "page" : undefined}
                aria-label={tool.name[lang]}
                className={itemClass}
                style={{ color: active ? "var(--xm-primary)" : "var(--xm-muted)" }}
              >
                {active && activeBar}
                <span className="text-[17px] leading-none" aria-hidden>
                  {tool.icon}
                </span>
                <span className="max-w-full truncate">{tool.short[lang]}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-label={ALL_TOOLS_LABEL[lang]}
            className={itemClass}
            style={{ color: moreActive ? "var(--xm-primary)" : "var(--xm-muted)" }}
          >
            {moreActive && activeBar}
            <span className="text-[17px] leading-none" aria-hidden>
              ⋯
            </span>
            <span className="max-w-full truncate">{MORE_LABEL[lang]}</span>
          </button>
        </div>
      </nav>

      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={ALL_TOOLS_LABEL[lang]}
        >
          <button
            type="button"
            aria-label={STRINGS[lang].close}
            className="absolute inset-0 h-full w-full"
            style={{ background: "rgba(4, 20, 13, 0.55)" }}
            onClick={() => setSheetOpen(false)}
          />
          <div
            className="xm-sheet absolute inset-x-0 bottom-0 max-h-[86dvh] overflow-y-auto rounded-t-[24px] border-t p-4 pb-6"
            style={{
              background: "var(--xm-card)",
              borderColor: "var(--xm-border)",
              paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))",
            }}
          >
            <div
              className="mx-auto mb-3 h-1 w-10 rounded-full"
              style={{ background: "var(--xm-border)" }}
              aria-hidden
            />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{ALL_TOOLS_LABEL[lang]}</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="xm-sm-btn"
                aria-label={STRINGS[lang].close}
              >
                ✕
              </button>
            </div>

            <p
              className="xm-mono mb-2 text-[11px] font-bold uppercase tracking-[0.08em]"
              style={{ color: "var(--xm-muted)" }}
            >
              {GROUP_LABELS.main[lang]}
            </p>
            <div className="mb-2 grid gap-2">
              {PROMINENT_TOOLS.map((tool) => (
                <ToolCardLink
                  key={tool.href}
                  tool={tool}
                  lang={lang}
                  prominent
                  active={tool.href === current}
                  onNavigate={() => setSheetOpen(false)}
                />
              ))}
            </div>
            <div className="mb-4 grid gap-2">
              {toolsByGroup("main")
                .filter((t) => !PROMINENT_TOOLS.some((p) => p.href === t.href))
                .map((tool) => (
                  <ToolCardLink
                    key={tool.href}
                    tool={tool}
                    lang={lang}
                    active={tool.href === current}
                    onNavigate={() => setSheetOpen(false)}
                  />
                ))}
            </div>

            {GROUP_ORDER.filter((g) => g !== "main").map((group) => (
              <div key={group} className="mb-4 last:mb-0">
                <p
                  className="xm-mono mb-2 text-[11px] font-bold uppercase tracking-[0.08em]"
                  style={{ color: "var(--xm-muted)" }}
                >
                  {GROUP_LABELS[group][lang]}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {toolsByGroup(group).map((tool) => (
                    <ToolCardLink
                      key={tool.href}
                      tool={tool}
                      lang={lang}
                      active={tool.href === current}
                      onNavigate={() => setSheetOpen(false)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Settings gear for the header (replaces the old Settings tab):
 * language, theme, privacy/terms and the short security note.
 */
export function SettingsMenu({
  lang,
  dark,
  setLang,
  setDark,
}: {
  lang: Lang;
  dark: boolean;
  setLang: (lang: Lang) => void;
  setDark: (dark: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const t = STRINGS[lang];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pill = (active: boolean) =>
    active
      ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
      : { background: "var(--xm-soft)", color: "var(--xm-primary)" };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="xm-sm-btn"
        aria-label={t.settings}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        ⚙
      </button>
      {open && (
        <div
          role="menu"
          className="xm-card absolute right-0 top-[calc(100%+8px)] z-50 w-60 p-4"
          style={{ boxShadow: "0 16px 40px rgba(4, 20, 13, 0.22)" }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{t.language}</span>
            <div className="flex gap-1.5">
              {(["bn", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className="rounded-full px-3 py-1 text-[13px] font-bold"
                  style={pill(lang === l)}
                >
                  {l === "bn" ? "বাংলা" : "English"}
                </button>
              ))}
            </div>
          </div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{t.theme}</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDark(false)}
                className="rounded-full px-3 py-1 text-[13px] font-bold"
                style={pill(!dark)}
              >
                ☀ {t.light}
              </button>
              <button
                type="button"
                onClick={() => setDark(true)}
                className="rounded-full px-3 py-1 text-[13px] font-bold"
                style={pill(dark)}
              >
                ☾ {t.dark}
              </button>
            </div>
          </div>
          <p className="mb-3 text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
            🔒 {t.securityBody}
          </p>
          <div className="flex gap-2">
            <Link href="/privacy" className="xm-chip px-3.5 py-1.5 text-[13px]" onClick={() => setOpen(false)}>
              {t.privacy}
            </Link>
            <Link href="/terms" className="xm-chip px-3.5 py-1.5 text-[13px]" onClick={() => setOpen(false)}>
              {t.terms}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
