import type { Lang } from "./i18n";

/**
 * Single registry of every public tool. Navigation (desktop buttons,
 * More dropdown, mobile bottom bar + sheet), the homepage all-tools
 * grid and ToolShell footer links all read from here — add a tool in
 * one place and it appears everywhere. Only real routes belong here.
 */

export type ToolGroup = "main" | "popular" | "mail";

export interface LocalizedText {
  bn: string;
  en: string;
}

export interface ToolDef {
  id: string;
  href: string;
  icon: string;
  group: ToolGroup;
  name: LocalizedText;
  /** Short label for the mobile bottom bar. */
  short: LocalizedText;
  desc: LocalizedText;
}

export const TOOLS = [
  {
    id: "outlook-code",
    href: "/",
    icon: "⚡",
    group: "main",
    name: { bn: "Outlook Code", en: "Outlook Code" },
    short: { bn: "কোড", en: "Code" },
    desc: {
      bn: "Outlook ও Hotmail থেকে verification code / OTP পান — একসাথে ৫০টা account পর্যন্ত",
      en: "Get verification codes / OTP from Outlook & Hotmail — up to 50 accounts at once",
    },
  },
  {
    id: "gmail-checker",
    href: "/gmail-checker",
    icon: "✔",
    group: "main",
    name: { bn: "Gmail Checker", en: "Gmail Checker" },
    short: { bn: "Gmail চেক", en: "Gmail" },
    desc: {
      bn: "Email format ও domain MX যাচাই, একসাথে ৩০০টা পর্যন্ত bulk",
      en: "Bulk email format & domain MX check, up to 300 at once",
    },
  },
  {
    id: "temp-mail",
    href: "/temp-mail",
    icon: "✉",
    group: "main",
    name: { bn: "Temp Mail", en: "Temp Mail" },
    short: { bn: "Temp Mail", en: "Temp" },
    desc: {
      bn: "অস্থায়ী disposable inbox — signup ছাড়াই code পান",
      en: "Disposable temporary inbox — get codes without signup",
    },
  },
  {
    id: "email-extractor",
    href: "/email-extractor",
    icon: "@",
    group: "popular",
    name: { bn: "Email Extractor", en: "Email Extractor" },
    short: { bn: "Extractor", en: "Extract" },
    desc: {
      bn: "যেকোনো text বা .txt file থেকে সব email address বের করুন",
      en: "Pull every email address out of any text or .txt file",
    },
  },
  {
    id: "duplicate-remover",
    href: "/duplicate-remover",
    icon: "⧉",
    group: "popular",
    name: { bn: "Duplicate Remover", en: "Duplicate Remover" },
    short: { bn: "Duplicate", en: "Dedupe" },
    desc: {
      bn: "List থেকে duplicate line মুছে পরিষ্কার করুন",
      en: "Remove duplicate lines and clean up any list",
    },
  },
  {
    id: "password-generator",
    href: "/password-generator",
    icon: "🔑",
    group: "popular",
    name: { bn: "Password Generator", en: "Password Generator" },
    short: { bn: "Password", en: "Password" },
    desc: {
      bn: "শক্তিশালী random password — browser-এই তৈরি, কোথাও save হয় না",
      en: "Strong random passwords generated in your browser, never stored",
    },
  },
  {
    id: "qr-generator",
    href: "/qr-generator",
    icon: "▦",
    group: "popular",
    name: { bn: "QR Generator", en: "QR Generator" },
    short: { bn: "QR কোড", en: "QR" },
    desc: {
      bn: "Text বা link থেকে QR code বানান, PNG download করুন",
      en: "Make a QR code from any text or link, download as PNG",
    },
  },
  {
    id: "currency-converter",
    href: "/currency-converter",
    icon: "৳",
    group: "popular",
    name: { bn: "Currency Converter", en: "Currency Converter" },
    short: { bn: "Currency", en: "Currency" },
    desc: {
      bn: "ডলার-টাকা, রিয়াল, দিরহাম — live rate দিয়ে convert করুন",
      en: "USD–BDT, Riyal, Dirham and more with live exchange rates",
    },
  },
  {
    id: "unit-converter",
    href: "/unit-converter",
    icon: "⇄",
    group: "popular",
    name: { bn: "Unit Converter", en: "Unit Converter" },
    short: { bn: "Unit", en: "Unit" },
    desc: {
      bn: "দৈর্ঘ্য, ওজন, বিঘা-কাঠা, তাপমাত্রা — সব unit convert করুন",
      en: "Length, weight, bigha-katha, temperature and more",
    },
  },
  {
    id: "word-counter",
    href: "/word-counter",
    icon: "≡",
    group: "popular",
    name: { bn: "Word Counter", en: "Word Counter" },
    short: { bn: "Word গণনা", en: "Words" },
    desc: {
      bn: "বাংলা/English লেখার শব্দ, অক্ষর, বাক্য ও keyword density",
      en: "Words, characters, sentences and keyword density (BN + EN)",
    },
  },
  {
    id: "case-converter",
    href: "/case-converter",
    icon: "Aa",
    group: "popular",
    name: { bn: "Case Converter", en: "Case Converter" },
    short: { bn: "Case", en: "Case" },
    desc: {
      bn: "UPPER, lower, Title, camelCase, snake_case — সব format একসাথে",
      en: "UPPER, lower, Title, camelCase, snake_case — all at once",
    },
  },
  {
    id: "outlook-checker",
    href: "/outlook-checker",
    icon: "◎",
    group: "mail",
    name: { bn: "Outlook Checker", en: "Outlook Checker" },
    short: { bn: "Outlook চেক", en: "Outlook" },
    desc: {
      bn: "Outlook / Hotmail / Live address-এর format ও MX যাচাই, bulk",
      en: "Bulk format & MX check for Outlook / Hotmail / Live addresses",
    },
  },
  {
    id: "disposable-checker",
    href: "/disposable-checker",
    icon: "🗑",
    group: "mail",
    name: { bn: "Disposable Checker", en: "Disposable Checker" },
    short: { bn: "Disposable", en: "Disposable" },
    desc: {
      bn: "Email বা domain অস্থায়ী (disposable) কিনা যাচাই করুন",
      en: "Check whether emails or domains are disposable / throwaway",
    },
  },
  {
    id: "mx-checker",
    href: "/mx-checker",
    icon: "MX",
    group: "mail",
    name: { bn: "MX Checker", en: "MX Checker" },
    short: { bn: "MX চেক", en: "MX" },
    desc: {
      bn: "Domain-এর mail server (MX record) ও priority দেখুন",
      en: "Look up a domain's mail servers (MX records) and priorities",
    },
  },
] as const satisfies readonly ToolDef[];

export type ToolHref = (typeof TOOLS)[number]["href"];
export type Tool = (typeof TOOLS)[number];

/** The three tools that stay in the header buttons / bottom bar. */
export const MAIN_TOOLS: readonly Tool[] = TOOLS.filter((t) => t.group === "main");

/** The two hero tools — largest cards in grids and the More sheet. */
export const PROMINENT_TOOLS: readonly Tool[] = TOOLS.filter(
  (t) => t.id === "outlook-code" || t.id === "gmail-checker",
);

export const GROUP_LABELS: Record<ToolGroup, LocalizedText> = {
  main: { bn: "প্রধান টুল", en: "Main tools" },
  popular: { bn: "জনপ্রিয় টুল", en: "Popular tools" },
  mail: { bn: "Mail টুল", en: "Mail tools" },
};

export const GROUP_ORDER: readonly ToolGroup[] = ["main", "popular", "mail"];

export function toolsByGroup(group: ToolGroup): Tool[] {
  return TOOLS.filter((t) => t.group === group);
}

export function toolByHref(href: string): Tool | undefined {
  return TOOLS.find((t) => t.href === href);
}

export function isMainTool(href: string | null): boolean {
  return href !== null && MAIN_TOOLS.some((t) => t.href === href);
}

export const MORE_LABEL: LocalizedText = { bn: "আরো", en: "More" };
export const ALL_TOOLS_LABEL: LocalizedText = { bn: "সব টুল", en: "All tools" };

export type { Lang };
