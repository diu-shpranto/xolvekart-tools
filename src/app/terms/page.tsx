import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "XolveMail terms: free public tool, only your own or authorized mailboxes, fair-use rate limits, no affiliation with Microsoft.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <InfoPage
      bn={{
        title: "Terms of Use",
        intro: "XolveMail ব্যবহার মানেই নিচের শর্তগুলো মেনে নেওয়া। সহজ ভাষায় লেখা হয়েছে।",
        sections: [
          {
            heading: "সেবাটা কী",
            body: "XolveMail একটি ফ্রি public tool, যা আপনার দেওয়া account line ব্যবহার করে Hotmail/Outlook/Live mailbox থেকে verification code এনে দেয়। কোনো login বা payment লাগে না।",
          },
          {
            heading: "শুধু অনুমতিপ্রাপ্ত mailbox",
            bullets: [
              "শুধু নিজের mailbox অথবা যার মালিকের স্পষ্ট অনুমতি আছে, সেটাই ব্যবহার করুন।",
              "অন্যের account-এ অনুমতি ছাড়া ঢোকা, code চুরি বা প্রতারণার কাজে ব্যবহার সম্পূর্ণ নিষিদ্ধ।",
              "আইন ভাঙলে তার দায় সম্পূর্ণ ব্যবহারকারীর; XolveMail দায়ী নয়।",
            ],
          },
          {
            heading: "Fair use ও rate limit",
            body: "সবার জন্য সেবা চালু রাখতে IP অনুযায়ী rate limit আছে (প্রতি মিনিটে ৬০টি request, দিনে সর্বোচ্চ ১০০০টি)। Limit এড়াতে botnet, proxy rotation বা অন্য কৌশল ব্যবহার নিষিদ্ধ। অপব্যবহার দেখলে access বন্ধ করা হতে পারে।",
          },
          {
            heading: "কোনো guarantee নেই",
            body: "সেবাটি \u201cas is\u201d দেওয়া হয়। Token expired হলে, Microsoft service বন্ধ থাকলে বা code না এলে XolveMail দায়ী নয়। গুরুত্বপূর্ণ account-এর জন্য অফিসিয়াল Outlook app/web ব্যবহার করাই ভালো।",
          },
          {
            heading: "অন্যান্য tool",
            body: "Temp Mail একটি তৃতীয় পক্ষের disposable mail service দিয়ে চলে (mail প্রায় ১ ঘণ্টা থাকে) — গুরুত্বপূর্ণ account-এ ব্যবহার করবেন না। 2FA secret ও FB UID যাচাই সম্পূর্ণ আপনার browser-এ হয়।",
          },
          {
            heading: "Microsoft-এর সাথে সম্পর্ক",
            body: "XolveMail Microsoft Corporation-এর পণ্য নয় এবং তাদের সাথে যুক্ত বা অনুমোদিত নয়। Outlook, Hotmail ও Microsoft নামগুলো তাদের নিজ নিজ মালিকের trademark।",
          },
          {
            heading: "শর্ত বদল",
            body: "প্রয়োজনে এই শর্ত বদলানো হতে পারে। বদলালে এই পেজেই নতুন version থাকবে; সেবা ব্যবহার চালিয়ে গেলে নতুন শর্ত মেনে নেওয়া হয়েছে বলে ধরা হবে।",
          },
        ],
      }}
      en={{
        title: "Terms of Use",
        intro: "By using XolveMail you agree to the terms below, written in plain language.",
        sections: [
          {
            heading: "What the service is",
            body: "XolveMail is a free public tool that uses the account line you provide to fetch verification codes from Hotmail/Outlook/Live mailboxes. No login or payment is required.",
          },
          {
            heading: "Authorized mailboxes only",
            bullets: [
              "Only use your own mailbox, or one whose owner has clearly authorized you.",
              "Accessing other people's accounts without permission, stealing codes, or any fraud is strictly prohibited.",
              "If you break the law, that is entirely your responsibility; XolveMail is not liable.",
            ],
          },
          {
            heading: "Fair use and rate limits",
            body: "To keep the service available for everyone there are per-IP rate limits (60 requests per minute, up to 1000 per day). Using botnets, proxy rotation or other tricks to evade limits is prohibited. Abusive access may be blocked.",
          },
          {
            heading: "No guarantees",
            body: "The service is provided \u201cas is\u201d. XolveMail is not responsible for expired tokens, Microsoft outages, or codes that do not arrive. For important accounts, prefer the official Outlook app/web.",
          },
          {
            heading: "Other tools",
            body: "Temp Mail runs through a third-party disposable mail service (mail lasts about 1 hour) — do not use it for important accounts. 2FA secrets and FB UID checks happen entirely in your browser.",
          },
          {
            heading: "Relationship with Microsoft",
            body: "XolveMail is not a Microsoft product and is not affiliated with or endorsed by Microsoft Corporation. Outlook, Hotmail and Microsoft are trademarks of their respective owners.",
          },
          {
            heading: "Changes to these terms",
            body: "These terms may change when needed. The new version will appear on this page; continuing to use the service means you accept the updated terms.",
          },
        ],
      }}
    />
  );
}
