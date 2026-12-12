"use client";

import Link from "next/link";

const TOOLS = [
  { href: "/", label: "Outlook Code" },
  { href: "/gmail-checker", label: "Gmail Checker" },
  { href: "/temp-mail", label: "Temp Mail" },
  { href: "/2fa", label: "2FA Generator" },
  { href: "/fb-uid", label: "FB UID" },
] as const;

export type ToolHref = (typeof TOOLS)[number]["href"];

/** Pill navigation between tools — compact on mobile, roomy on desktop. */
export default function ToolNav({ current }: { current: ToolHref }) {
  return (
    <nav aria-label="Tools" className="hidden flex-wrap gap-1.5 lg:flex lg:justify-end">
      {TOOLS.map((tool) => {
        const active = tool.href === current;
        return (
          <Link
            key={tool.href}
            href={tool.href}
            aria-current={active ? "page" : undefined}
            className="rounded-full px-3 py-1.5 text-xs font-bold transition-colors lg:px-3.5 lg:text-[13px]"
            style={
              active
                ? { background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }
                : {
                    background: "var(--xm-card)",
                    color: "var(--xm-muted)",
                    border: "1px solid var(--xm-border)",
                  }
            }
          >
            {tool.label}
          </Link>
        );
      })}
    </nav>
  );
}
