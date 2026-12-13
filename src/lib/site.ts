/** Public site URL from env, used for canonical/OG/sitemap/share links. */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) return raw.replace(/\/+$/, "");
  return "http://localhost:3000";
}

export const SITE_NAME = "CodeByXolve";
export const SITE_TITLE =
  "Get Code from Outlook & Hotmail Free — Verification Code / OTP | CodeByXolve";
export const SITE_DESCRIPTION =
  "Get code from Outlook, Hotmail & Live mailboxes in seconds — paste your account line and fetch the verification code / OTP instantly. Outlook get code in bulk for up to 50 accounts, free, no login, password never sent to the server, nothing stored. Plus a free Gmail checker and temp mail.";
