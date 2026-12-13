import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "CodeByXolve privacy: passwords never collected, tokens and codes never stored or logged. Only your own or authorized mailboxes.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <InfoPage
      bn={{
        title: "Privacy Policy",
        intro:
          "সহজ ভাষায়: CodeByXolve আপনার password server-এ নেয় না, code সংরক্ষণ করে না, আর account-ও খুলতে হয় না। নিচে বিস্তারিত।",
        sections: [
          {
            heading: "যা process করা হয়",
            body: "আপনি যে account line paste করেন (email, refresh token, client ID), সেটা শুধু ওই মুহূর্তে Microsoft-এর কাছে পাঠানো হয় verification code আনার জন্য। সাম্প্রতিক mail-এর তালিকা ও পুরো লেখা শুধু line দেওয়া ব্যক্তিকেই (আপনাকে) দেখানো হয় — কোথাও সংরক্ষণ বা log করা হয় না।",
          },
          {
            heading: "যা কখনো সংরক্ষণ করা হয় না",
            bullets: [
              "Password — চাওয়াই হয় না; পুরোনো ফরম্যাটে থাকলে সেটা শুধু আপনার ব্রাউজার tab-এর memory-তে থাকে যাতে আপনি copy করতে পারেন, server-এ কখনো পাঠানো হয় না, আর API-তে password field পাঠালে reject হয়।",
              "Refresh token — database-এ রাখা হয় না, log-এও লেখা হয় না।",
              "Verification code ও email body — কোথাও store করা হয় না।",
              "কোনো user account, profile বা tracking database নেই।",
            ],
          },
          {
            heading: "আপনার browser-এ যা থাকে",
            body: "শুধু ভাষা/theme পছন্দ আপনার নিজের browser-এর localStorage-এ থাকে। এগুলো server-এ পাঠানো হয় না।",
          },
          {
            heading: "Rate limit ও abuse প্রতিরোধ",
            body: "অপব্যবহার ঠেকাতে IP অনুযায়ী সাময়িক rate limit গণনা server memory-তে থাকে; এটি কোনো স্থায়ী record নয় এবং server restart হলেই মুছে যায়। প্রয়োজনে Cloudflare Turnstile দিয়ে মানুষ যাচাই করা হতে পারে।",
          },
          {
            heading: "Analytics",
            body: "Site owner analytics চালু করলে (Google Analytics বা Plausible) শুধু page view-এর মতো সাধারণ পরিসংখ্যান দেখা হয়। আপনার paste করা line, token বা code কখনো analytics-এ যায় না।",
          },
          {
            heading: "অন্যান্য tool (Temp Mail, Gmail Checker)",
            bullets: [
              "Temp Mail: mailbox একটি তৃতীয় পক্ষের disposable mail service সরবরাহ করে — ওই address-এ আসা mail তাদের server দিয়ে যায় এবং প্রায় ১ ঘণ্টা পর মুছে যায়। গুরুত্বপূর্ণ account-এর জন্য ব্যবহার করবেন না। আমাদের server mail সংরক্ষণ করে না।",
              "Gmail Checker: email গুলো শুধু ওই একটা check-এর জন্য server-এ যায় (format ও domain-এর mail server যাচাই), তারপর ফেলে দেওয়া হয় — আমরা সংরক্ষণ বা log করি না। Gmail-এর live/verify/disabled status জানতে Gmail address গুলো তৃতীয় পক্ষের checking service-এ পাঠানো হয়।",
            ],
          },
          {
            heading: "Microsoft-এর সাথে সম্পর্ক",
            body: "CodeByXolve Microsoft, Outlook বা Hotmail-এর সাথে যুক্ত নয় এবং তাদের অনুমোদিতও নয়। Mail পড়া হয় Microsoft-এর অফিসিয়াল পদ্ধতিতে।",
          },
          {
            heading: "আপনার দায়িত্ব",
            body: "শুধু নিজের বা যার অনুমতি আছে এমন mailbox ব্যবহার করুন। অন্যের mailbox-এ অনুমতি ছাড়া ঢোকা আইনত অপরাধ হতে পারে — এর দায় সম্পূর্ণ ব্যবহারকারীর।",
          },
        ],
      }}
      en={{
        title: "Privacy Policy",
        intro:
          "In plain words: CodeByXolve never collects your password, never stores tokens or codes, and needs no account. Details below.",
        sections: [
          {
            heading: "What is processed",
            body: "The account line you paste (email, refresh token, client ID) is sent only at that moment to Microsoft to fetch the verification code. The recent mail list and full mail text are shown only to the person who supplied the line (you) — they are never stored or logged.",
          },
          {
            heading: "What is never stored",
            bullets: [
              "Passwords — never asked for; in the legacy format the password stays only in your browser tab memory so you can copy it, is never sent to the server, and the API rejects any password field.",
              "Refresh tokens — not kept in any database and never written to logs.",
              "Verification codes and email bodies — stored nowhere.",
              "No user accounts, profiles or tracking database exist.",
            ],
          },
          {
            heading: "What stays in your browser",
            body: "Only language/theme preferences live in your own browser's localStorage. They are never sent to the server.",
          },
          {
            heading: "Rate limits and abuse prevention",
            body: "Temporary per-IP rate-limit counters are kept in server memory to prevent abuse; they are not a permanent record and vanish on restart. Cloudflare Turnstile human checks may be used when enabled.",
          },
          {
            heading: "Analytics",
            body: "If the site owner enables analytics (Google Analytics or Plausible), only general statistics like page views are measured. Your pasted lines, tokens and codes never go to analytics.",
          },
          {
            heading: "Other tools (Temp Mail, Gmail Checker)",
            bullets: [
              "Temp Mail: the mailbox is provided by a third-party disposable mail service — mail to that address passes through their servers and is deleted after about 1 hour. Do not use it for important accounts. Our server does not store the mail.",
              "Gmail Checker: emails reach our server only for that one check (format and domain mail-server lookup), then are discarded — we never store or log them. To determine Gmail live/verify/disabled status, Gmail addresses are sent to a third-party checking service.",
            ],
          },
          {
            heading: "Relationship with Microsoft",
            body: "CodeByXolve is not affiliated with or endorsed by Microsoft, Outlook or Hotmail. Mail is read through Microsoft's official method.",
          },
          {
            heading: "Your responsibility",
            body: "Only use mailboxes you own or are authorized to access. Accessing someone else's mailbox without permission may be illegal — that responsibility is entirely the user's.",
          },
        ],
      }}
    />
  );
}
