import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "CodeByXolve privacy: passwords never collected, tokens and codes never stored or logged. Only your own or authorized mailboxes.",
  alternates: { canonical: "/privacy" },
  openGraph: { type: "website", title: "Privacy Policy | CodeByXolve", url: "/privacy", locale: "bn_BD" },
  twitter: { card: "summary", title: "Privacy Policy | CodeByXolve" },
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
            heading: "Analytics (Google Analytics)",
            body: "এই site Google Analytics 4 (GA4) ব্যবহার করে visitor পরিসংখ্যান বোঝার জন্য। GA4 আপনার browser-এ cookie বসায় এবং page view, device/browser ধরন ও মোটামুটি অবস্থানের মতো তথ্য Google-এর কাছে পাঠায়, Google-এর নিজস্ব privacy policy অনুযায়ী। আপনার paste করা account line, token, password বা verification code কখনো analytics-এ পাঠানো হয় না। চাইলে browser setting থেকে cookie বন্ধ বা block করতে পারেন — tool তবু চলবে।",
          },
          {
            heading: "অন্যান্য tool (Temp Mail)",
            bullets: [
              "Temp Mail: mailbox একটি তৃতীয় পক্ষের disposable mail service সরবরাহ করে — ওই address-এ আসা mail তাদের server দিয়ে যায় এবং প্রায় ১ ঘণ্টা পর মুছে যায়। গুরুত্বপূর্ণ account-এর জন্য ব্যবহার করবেন না। আমাদের server mail সংরক্ষণ করে না।",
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
          {
            heading: "শিশুদের জন্য নয়",
            body: "এই সেবা শিশুদের উদ্দেশ্যে তৈরি নয় এবং আমরা জেনেশুনে শিশুদের তথ্য সংগ্রহ করি না।",
          },
          {
            heading: "যোগাযোগ ও আপনার অধিকার",
            body: "Privacy নিয়ে প্রশ্ন, তথ্য সংক্রান্ত অনুরোধ বা abuse report-এর জন্য email করুন: xolvekart@gmail.com। আমরা আপনার token/code সংরক্ষণ করি না বলে মুছে দেওয়ার মতো account data আমাদের কাছে থাকে না; analytics cookie আপনি নিজের browser থেকেই মুছতে পারেন।",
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
            heading: "Analytics (Google Analytics)",
            body: "This site uses Google Analytics 4 (GA4) to understand visitor statistics. GA4 sets cookies in your browser and sends data such as page views, device/browser type and approximate location to Google, under Google's own privacy policy. Your pasted account lines, tokens, passwords and verification codes are never sent to analytics. You can block or delete cookies in your browser settings — the tool will still work.",
          },
          {
            heading: "Other tools (Temp Mail)",
            bullets: [
              "Temp Mail: the mailbox is provided by a third-party disposable mail service — mail to that address passes through their servers and is deleted after about 1 hour. Do not use it for important accounts. Our server does not store the mail.",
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
          {
            heading: "Not directed at children",
            body: "This service is not directed at children, and we do not knowingly collect information from children.",
          },
          {
            heading: "Contact and your rights",
            body: "For privacy questions, data requests, or abuse reports, email xolvekart@gmail.com. Because we never store your tokens or codes, there is no account data of yours for us to delete; analytics cookies can be removed in your own browser at any time.",
          },
        ],
      }}
    />
  );
}
