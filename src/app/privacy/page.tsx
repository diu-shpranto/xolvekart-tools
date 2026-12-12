import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "XolveMail privacy: passwords never collected, tokens and codes never stored or logged. Only your own or authorized mailboxes.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <InfoPage
      bn={{
        title: "Privacy Policy",
        intro:
          "সহজ ভাষায়: XolveMail আপনার password নেয় না, token বা code সংরক্ষণ করে না, আর account-ও খুলতে হয় না। নিচে বিস্তারিত।",
        sections: [
          {
            heading: "যা process করা হয়",
            body: "আপনি যে account line paste করেন (email, refresh token, client ID), সেটা শুধু ওই মুহূর্তে Microsoft-এর অফিসিয়াল Graph API বা IMAP-এ পাঠানো হয় verification code আনার জন্য। সাম্প্রতিক mail-এর তালিকা ও পুরো লেখা শুধু line দেওয়া ব্যক্তিকেই (আপনাকে) দেখানো হয় — কোথাও সংরক্ষণ বা log করা হয় না।",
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
            body: "ভাষা/theme পছন্দ আর ইতিহাসের metadata (সময়, masked email, status) শুধু আপনার নিজের browser-এর localStorage-এ থাকে। Settings থেকে যেকোনো সময় মুছে ফেলতে পারবেন। এগুলো server-এ পাঠানো হয় না।",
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
            heading: "Microsoft-এর সাথে সম্পর্ক",
            body: "XolveMail Microsoft, Outlook বা Hotmail-এর সাথে যুক্ত নয় এবং তাদের অনুমোদিতও নয়। Mail পড়া হয় Microsoft Graph API দিয়ে, আপনার দেওয়া token-এর নিজের client ID ব্যবহার করে।",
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
          "In plain words: XolveMail never collects your password, never stores tokens or codes, and needs no account. Details below.",
        sections: [
          {
            heading: "What is processed",
            body: "The account line you paste (email, refresh token, client ID) is sent only at that moment to Microsoft's official Graph API or IMAP to fetch the verification code. The recent mail list and full mail text are shown only to the person who supplied the line (you) — they are never stored or logged.",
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
            body: "Language/theme preferences and history metadata (time, masked email, status) live only in your own browser's localStorage. You can clear them anytime in Settings. They are never sent to the server.",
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
            heading: "Relationship with Microsoft",
            body: "XolveMail is not affiliated with or endorsed by Microsoft, Outlook or Hotmail. Mail is read through the Microsoft Graph API using the client ID that belongs to your token.",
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
