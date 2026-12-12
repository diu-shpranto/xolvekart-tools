import type { Confidence, MailMessage } from "./types";

/**
 * Pure OTP extraction. No network, no storage — text in, candidates out.
 */

export interface CodeCandidate {
  code: string;
  score: number;
  confidence: Confidence;
  platform?: string;
}

const KEYWORDS = [
  "verification code",
  "confirmation code",
  "security code",
  "login code",
  "one-time",
  "one time",
  "passcode",
  "otp",
  "pin",
  "code",
  "verify",
  "কোড",
  "যাচাই",
];

const PLATFORM_SENDERS: Array<{ match: RegExp; name: string }> = [
  { match: /google|gmail|youtube/i, name: "Google" },
  { match: /facebook|meta|instagram/i, name: "Facebook" },
  { match: /microsoft|outlook|live\.com|accountprotection/i, name: "Microsoft" },
  { match: /linkedin/i, name: "LinkedIn" },
  { match: /whatsapp/i, name: "WhatsApp" },
  { match: /telegram/i, name: "Telegram" },
  { match: /amazon/i, name: "Amazon" },
  { match: /apple|icloud/i, name: "Apple" },
  { match: /netflix/i, name: "Netflix" },
  { match: /spotify/i, name: "Spotify" },
];

export function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Remove things that look like numbers but are not codes. */
function scrub(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\b\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?\b/g, " ") // ISO dates
    .replace(/\b\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}\b/g, " ") // dd/mm/yyyy
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\s*(am|pm)?\b/gi, " ") // times
    .replace(/(?:[$€£৳]|USD|BDT|Tk\.?)\s*\d[\d,]*(\.\d+)?/gi, " ") // amounts before
    .replace(/\b\d[\d,]*\.\d{2}\b/g, " ") // decimal amounts
    .replace(/\+?\d[\d\s-]{9,}\d/g, " ") // phone-like long sequences
    .replace(/\b\d{9,}\b/g, " "); // any 9+ digit run (tracking/order ids)
}

function confidenceFor(score: number): Confidence {
  if (score >= 70) return "high";
  if (score >= 45) return "medium";
  return "low";
}

export function extractCodes(rawText: string, senderHint = ""): CodeCandidate[] {
  const text = scrub(htmlToText(rawText));
  const lower = text.toLowerCase();
  const platform = PLATFORM_SENDERS.find((p) => p.match.test(senderHint))?.name;
  const byCode = new Map<string, CodeCandidate>();

  const add = (code: string, score: number, plat?: string) => {
    const existing = byCode.get(code);
    if (!existing || score > existing.score) {
      byCode.set(code, { code, score, confidence: confidenceFor(score), platform: plat ?? platform });
    }
  };

  // Google style: G-123456
  for (const m of text.matchAll(/\bG-(\d{6})\b/g)) {
    add(m[1], 95, "Google");
  }

  // Generic numeric candidates with keyword proximity scoring.
  for (const m of text.matchAll(/\b(\d{4,8})\b/g)) {
    const code = m[1];
    const index = m.index ?? 0;

    // Year guard: 2020-2030 alone is almost never a code unless a strong
    // keyword sits immediately next to it.
    const asYear = code.length === 4 && Number(code) >= 2020 && Number(code) <= 2030;

    const windowStart = Math.max(0, index - 90);
    const before = lower.slice(windowStart, index);
    const after = lower.slice(index + code.length, index + code.length + 60);

    let keywordScore = 0;
    let nearest = Infinity;
    for (const kw of KEYWORDS) {
      const bIdx = before.lastIndexOf(kw);
      if (bIdx >= 0) nearest = Math.min(nearest, before.length - (bIdx + kw.length));
      const aIdx = after.indexOf(kw);
      if (aIdx >= 0) nearest = Math.min(nearest, aIdx);
    }
    if (nearest <= 4) keywordScore = 55;
    else if (nearest <= 15) keywordScore = 48;
    else if (nearest <= 35) keywordScore = 38;
    else if (nearest <= 70) keywordScore = 24;
    else if (nearest < Infinity) keywordScore = 12;

    if (asYear && nearest > 15) continue;
    if (keywordScore === 0 && !platform) continue; // bare number, no context

    const lengthScore = code.length === 6 ? 30 : code.length === 5 ? 26 : code.length === 4 ? 16 : 20;
    const platformScore = platform ? 12 : 0;
    const colonBonus = /[:：]\s*$/.test(before.slice(-4)) ? 6 : 0;

    add(code, Math.min(100, lengthScore + keywordScore + platformScore + colonBonus));
  }

  return [...byCode.values()].sort((a, b) => b.score - a.score);
}

export interface MessageMatch {
  message: MailMessage;
  candidate: CodeCandidate;
  otherCodes: string[];
}

export interface ExtractFilters {
  senderKeyword?: string;
  sinceMs?: number;
}

/**
 * Pick the best code across messages (newest first input expected).
 * Recency breaks ties: a slightly weaker code in the newest mail beats a
 * stronger-looking code in an old mail.
 */
export function extractFromMessages(
  messages: MailMessage[],
  filters: ExtractFilters = {},
): MessageMatch | null {
  const keyword = filters.senderKeyword?.trim().toLowerCase();
  let best: (MessageMatch & { rank: number }) | null = null;

  messages.forEach((message, i) => {
    if (filters.sinceMs && new Date(message.receivedAt).getTime() < filters.sinceMs) return;
    if (
      keyword &&
      !`${message.fromName} ${message.fromAddress} ${message.subject}`.toLowerCase().includes(keyword)
    ) {
      return;
    }
    const senderHint = `${message.fromName} ${message.fromAddress}`;
    const candidates = extractCodes(`${message.subject}\n${message.bodyText || message.preview}`, senderHint);
    const top = candidates[0];
    if (!top || top.confidence === "low") return;
    const rank = top.score - i * 6; // recency decay
    if (!best || rank > best.rank) {
      best = {
        message,
        candidate: top,
        otherCodes: candidates.slice(1, 4).map((c) => c.code),
        rank,
      };
    }
  });

  if (!best) return null;
  const { message, candidate, otherCodes } = best as MessageMatch & { rank: number };
  return { message, candidate, otherCodes };
}
