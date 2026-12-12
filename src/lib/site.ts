/** Public site URL from env, used for canonical/OG/sitemap/share links. */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) return raw.replace(/\/+$/, "");
  return "http://localhost:3000";
}

export const SITE_NAME = "XolveMail";
export const SITE_TITLE =
  "XolveMail — Get Hotmail & Outlook Verification Code Free | OTP Fetch";
export const SITE_DESCRIPTION =
  "Free tool to fetch Hotmail, Outlook & Live verification codes (OTP) in seconds via Microsoft Graph API. Bulk fetch up to 50 accounts, no login, passwords never collected, nothing stored.";
