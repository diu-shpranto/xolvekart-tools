"use client";

import { useState, type ReactNode } from "react";
import { STRINGS, type Lang } from "@/lib/i18n";

/** Clipboard copy with fallback + transient "copied" key state. */
export function useCopy() {
  const [copiedKey, setCopiedKey] = useState("");
  async function copy(text: string, key: string) {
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
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1600);
  }
  return { copiedKey, copy };
}

export function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Console-window card used by the Phase A tools (matches Gmail checker). */
export function ToolCard({
  title,
  counter,
  children,
}: {
  title: string;
  counter?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="xm-card overflow-hidden">
      <div className="xm-console-bar">
        <span className="xm-dot xm-dot-r" aria-hidden />
        <span className="xm-dot xm-dot-y" aria-hidden />
        <span className="xm-dot xm-dot-g" aria-hidden />
        <span className="ml-1 truncate">{title}</span>
        {counter !== undefined && (
          <span className="ml-auto flex-none xm-mono text-xs">{counter}</span>
        )}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function ToggleChip({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="rounded-full px-3 py-1.5 text-xs font-bold transition-colors"
      style={
        checked
          ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
          : {
              background: "var(--xm-surface2)",
              color: "var(--xm-muted)",
              border: "1px solid var(--xm-border)",
            }
      }
    >
      {checked ? "✓ " : ""}
      {label}
    </button>
  );
}

export function StatChips({
  items,
}: {
  items: Array<{ label: string; value: number; danger?: boolean }>;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="status">
      {items.map((item) => (
        <span
          key={item.label}
          className="rounded-full px-2.5 py-1 text-xs font-bold"
          style={
            item.danger && item.value > 0
              ? { background: "var(--xm-danger-bg)", color: "var(--xm-danger)" }
              : { background: "var(--xm-soft)", color: "var(--xm-primary)" }
          }
        >
          {item.label}: {item.value}
        </span>
      ))}
    </div>
  );
}

/** Copy / download / clear action row shared by list tools. */
export function ListActions({
  lang,
  copyLabel,
  copied,
  onCopy,
  onDownload,
  disabled,
}: {
  lang: Lang;
  copyLabel: string;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
  disabled?: boolean;
}) {
  const t = STRINGS[lang];
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onCopy}
        disabled={disabled}
        className="xm-btn-primary px-4 py-2 text-sm disabled:opacity-50"
      >
        {copied ? `✓ ${t.copied}` : `⧉ ${copyLabel}`}
      </button>
      <button
        type="button"
        onClick={onDownload}
        disabled={disabled}
        className="xm-sm-btn disabled:opacity-50"
      >
        ⬇ .txt
      </button>
    </div>
  );
}

export const monoTextareaClass =
  "xm-input xm-mono w-full resize-y p-3 text-[13px] leading-relaxed";
