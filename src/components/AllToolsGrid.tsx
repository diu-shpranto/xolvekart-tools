"use client";

import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { ALL_TOOLS_LABEL, PROMINENT_TOOLS, TOOLS, type Tool } from "@/lib/tools";

const COPY = {
  bn: {
    sub: "সব tool ফ্রি, login লাগবে না।",
    mainBadge: "প্রধান tool",
    open: "Tool খুলুন →",
  },
  en: {
    sub: "Every tool is free, no login needed.",
    mainBadge: "Main tool",
    open: "Open tool →",
  },
} as const;

function ToolCard({
  tool,
  lang,
  prominent = false,
}: {
  tool: Tool;
  lang: Lang;
  prominent?: boolean;
}) {
  const c = COPY[lang];
  return (
    <Link
      href={tool.href}
      className={`xm-card xm-info block ${prominent ? "p-5 sm:p-6" : "p-4"}`}
      style={
        prominent
          ? {
              background:
                "linear-gradient(135deg, var(--xm-soft), var(--xm-card) 65%)",
              borderColor: "color-mix(in srgb, var(--xm-primary) 35%, var(--xm-border))",
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden
          className={`xm-mono flex flex-none items-center justify-center rounded-2xl font-bold ${
            prominent ? "h-12 w-12 text-xl" : "h-10 w-10 text-base"
          }`}
          style={{
            background: prominent ? "var(--xm-primary)" : "var(--xm-soft)",
            color: prominent ? "var(--xm-primary-ink)" : "var(--xm-primary)",
          }}
        >
          {tool.icon}
        </span>
        {prominent && (
          <span className="xm-chip px-2.5 py-0.5 text-[11px]">{c.mainBadge}</span>
        )}
      </div>
      <p className={`mt-3 font-extrabold ${prominent ? "text-lg" : "text-[15px]"}`}>
        {tool.name[lang]}
      </p>
      <p
        className={`mt-1 leading-relaxed ${prominent ? "text-sm" : "text-xs"}`}
        style={{ color: "var(--xm-muted)" }}
      >
        {tool.desc[lang]}
      </p>
      <p
        className="mt-2.5 text-xs font-bold"
        style={{ color: "var(--xm-primary)" }}
      >
        {c.open}
      </p>
    </Link>
  );
}

/**
 * Homepage "সব টুল / All tools" section — secondary to the Get Code
 * hero tool above it. Outlook Code as the one prominent card, then
 * every other tool in a smaller grid. Reads the shared registry.
 */
export default function AllToolsGrid({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const rest = TOOLS.filter(
    (tool) => !PROMINENT_TOOLS.some((p) => p.href === tool.href),
  );
  return (
    <section className="mt-10" aria-label={ALL_TOOLS_LABEL[lang]}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
          {ALL_TOOLS_LABEL[lang]}
        </h2>
        <p className="text-sm" style={{ color: "var(--xm-muted)" }}>
          {c.sub}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {PROMINENT_TOOLS.map((tool) => (
          <ToolCard key={tool.href} tool={tool} lang={lang} prominent />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {rest.map((tool) => (
          <ToolCard key={tool.href} tool={tool} lang={lang} />
        ))}
      </div>
    </section>
  );
}
