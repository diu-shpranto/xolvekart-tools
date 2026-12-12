import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Developer API Docs",
  description:
    "XolveMail public API: POST /api/fetch to get Hotmail/Outlook verification codes as JSON. Free, no API key, placeholder examples and error reference.",
  alternates: { canonical: "/docs" },
};

const REQUEST_EXAMPLE = `curl -X POST "https://YOUR-DOMAIN/api/fetch" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@hotmail.com",
    "refreshToken": "YOUR_REFRESH_TOKEN",
    "clientId": "00000000-0000-0000-0000-000000000000",
    "senderKeyword": "facebook",
    "sinceMs": 1735689600000
  }'`;

const RESPONSE_EXAMPLE = `{
  "status": "success",
  "email": "user@hotmail.com",
  "code": "482913",
  "confidence": "high",
  "sender": "Facebook",
  "senderAddress": "security@facebookmail.com",
  "subject": "Your confirmation code",
  "receivedAt": "2026-12-13T03:40:00Z",
  "source": "inbox"
}`;

const PYTHON_EXAMPLE = `import requests

r = requests.post(
    "https://YOUR-DOMAIN/api/fetch",
    json={
        "email": "user@hotmail.com",
        "refreshToken": "YOUR_REFRESH_TOKEN",
        "clientId": "00000000-0000-0000-0000-000000000000",
    },
    timeout=30,
)
data = r.json()
print(data.get("code") if data.get("status") == "success" else data)`;

export default function DocsPage() {
  return (
    <InfoPage
      bn={{
        title: "Developer API",
        intro:
          "নিজের bot, script বা app থেকে Hotmail/Outlook verification code আনুন — একটা POST, JSON response। API key লাগবে না।",
        sections: [
          {
            heading: "Endpoint",
            body: "POST /api/fetch — এক request-এ এক account। Bulk-এর জন্য নিজের দিক থেকে loop করুন (concurrency কম রাখুন)। Content-Type: application/json।",
            code: REQUEST_EXAMPLE,
          },
          {
            heading: "Request fields",
            bullets: [
              "email (required) — Hotmail/Outlook/Live ঠিকানা।",
              "refreshToken (required) — Microsoft OAuth refresh token।",
              "clientId (required) — token-টা যে app-এর জন্য issue হয়েছিল, তার UUID।",
              "senderKeyword (optional) — sender-এ এই শব্দ থাকতে হবে, যেমন facebook।",
              "sinceMs (optional) — এই সময়ের (Unix ms) আগের email বাদ।",
              "password পাঠাবেন না — পাঠালে 400 password_not_accepted আসবে। Password কখনোই লাগে না।",
            ],
          },
          { heading: "Response (সফল হলে)", code: RESPONSE_EXAMPLE },
          {
            heading: "Status ও error",
            bullets: [
              "success — code পাওয়া গেছে।",
              "no_code — inbox/Junk-এ মিলে যাওয়া code নেই।",
              "token_expired — refresh token expired/revoked, নতুন token লাগবে।",
              "invalid — token বা client ID গ্রহণ হয়নি।",
              "graph_error / network_error — Microsoft-এর দিকের সমস্যা, পরে আবার চেষ্টা করুন।",
              "rate_limited (HTTP 429) — retryAfterSeconds দেখে অপেক্ষা করুন।",
              "invalid_request / password_not_accepted (HTTP 400), body_too_large (HTTP 413)।",
            ],
          },
          {
            heading: "Rate limit",
            body: "প্রতি IP: মিনিটে ৬০টি request, দিনে সর্বোচ্চ ১০০০টি। Request body সর্বোচ্চ 16 KB। Site-এ Turnstile human check চালু থাকলে web UI দিয়ে একবার যাচাই করতে হতে পারে।",
          },
          { heading: "Python উদাহরণ", code: PYTHON_EXAMPLE },
          {
            heading: "নিয়ম",
            body: "শুধু নিজের বা অনুমতিপ্রাপ্ত mailbox-এর জন্য ব্যবহার করুন। Token/code সংরক্ষণ করা হয় না। বিস্তারিত Privacy ও Terms পেজে আছে।",
          },
        ],
      }}
      en={{
        title: "Developer API",
        intro:
          "Fetch Hotmail/Outlook verification codes from your own bot, script or app — one POST, JSON back. No API key needed.",
        sections: [
          {
            heading: "Endpoint",
            body: "POST /api/fetch — one account per request. For bulk, loop on your side with low concurrency. Content-Type: application/json.",
            code: REQUEST_EXAMPLE,
          },
          {
            heading: "Request fields",
            bullets: [
              "email (required) — Hotmail/Outlook/Live address.",
              "refreshToken (required) — Microsoft OAuth refresh token.",
              "clientId (required) — UUID of the app the token was issued for.",
              "senderKeyword (optional) — sender must contain this word, e.g. facebook.",
              "sinceMs (optional) — ignore emails older than this Unix ms time.",
              "Never send a password — it returns 400 password_not_accepted. A password is never needed.",
            ],
          },
          { heading: "Response (success)", code: RESPONSE_EXAMPLE },
          {
            heading: "Status and errors",
            bullets: [
              "success — code found.",
              "no_code — no matching code in inbox/Junk.",
              "token_expired — refresh token expired/revoked; a fresh token is needed.",
              "invalid — token or client ID rejected.",
              "graph_error / network_error — Microsoft-side problem; retry later.",
              "rate_limited (HTTP 429) — wait retryAfterSeconds.",
              "invalid_request / password_not_accepted (HTTP 400), body_too_large (HTTP 413).",
            ],
          },
          {
            heading: "Rate limits",
            body: "Per IP: 60 requests per minute, up to 1000 per day. Request body max 16 KB. If the site enables Turnstile human checks, verify once through the web UI first.",
          },
          { heading: "Python example", code: PYTHON_EXAMPLE },
          {
            heading: "Rules",
            body: "Only for mailboxes you own or are authorized to access. Tokens/codes are never stored. See the Privacy and Terms pages for details.",
          },
        ],
      }}
    />
  );
}
