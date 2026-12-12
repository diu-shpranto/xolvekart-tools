/** Public site URL from env, used for canonical/OG/sitemap/share links. */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) return raw.replace(/\/+$/, "");
  return "http://localhost:3000";
}

export const SITE_NAME = "XolveMail";
export const SITE_TITLE =
  "Get Code from Outlook & Hotmail Free — Verification Code / OTP | XolveMail";
export const SITE_DESCRIPTION =
  "Get verification code from Outlook, Hotmail & Live mailboxes in seconds — paste your account line and fetch the OTP instantly. Bulk fetch up to 50 accounts, no login, password never sent to the server, nothing stored. Plus free Gmail checker, temp mail, 2FA generator and FB UID tools.";
