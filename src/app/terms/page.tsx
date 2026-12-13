import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "CodeByXolve terms: use only accounts you own or are authorized to access. Free public tool, fair-use limits, no affiliation with Microsoft.",
  alternates: { canonical: "/terms" },
  openGraph: { type: "website", title: "Terms of Use | CodeByXolve", url: "/terms", locale: "bn_BD" },
  twitter: { card: "summary", title: "Terms of Use | CodeByXolve" },
};

export default function TermsPage() {
  return (
    <InfoPage
      bn={{
        title: "Terms of Use",
        intro: "CodeByXolve ব্যবহার মানেই নিচের শর্তগুলো মেনে নেওয়া। সহজ ভাষায় লেখা হয়েছে।",
        sections: [
          {
            heading: "সেবাটা কী",
            body: "CodeByXolve একটি ফ্রি public tool, যা আপনার দেওয়া account line ব্যবহার করে Hotmail/Outlook/Live mailbox থেকে verification code এনে দেয়। কোনো login বা payment লাগে না।",
          },
          {
            heading: "শুধু নিজের বা অনুমতিপ্রাপ্ত account",
            bullets: [
              "শুধু সেই account ব্যবহার করুন যার মালিক আপনি নিজে, অথবা যার মালিক আপনাকে স্পষ্টভাবে অনুমতি দিয়েছে।",
              "অন্যের token বা account অনুমতি ছাড়া ব্যবহার সম্পূর্ণ নিষিদ্ধ — এটি Microsoft-এর শর্ত ও প্রযোজ্য আইন ভাঙতে পারে।",
              "আপনি যে account/token জমা দেন এবং তার সব পরিণতির দায় সম্পূর্ণ আপনার একার; CodeByXolve এর জন্য দায়ী নয়।",
            ],
          },
          {
            heading: "নিষিদ্ধ কাজ",
            bullets: [
              "Phishing, প্রতারণা (fraud) বা অন্যের পরিচয় ধারণ (impersonation)।",
              "Account বিক্রি/কেনাবেচা বা trading-এ সহায়তা করা।",
              "Spam পাঠানো বা spam-এর কাজে code সংগ্রহ করা।",
              "কোনো নিরাপত্তা ব্যবস্থা (security measure) এড়ানো বা ভাঙার চেষ্টা।",
              "অন্যের account-এ অনুমতি ছাড়া ঢোকা বা code চুরি।",
            ],
          },
          {
            heading: "Token ও password কীভাবে handle হয়",
            body: "Token শুধু ওই একটা request-এর সময় memory-তে process করা হয় — সংরক্ষণ, log বা বিক্রি করা হয় না, request শেষ হলেই ফেলে দেওয়া হয়। Password server-এ কখনো পাঠানো হয় না; পুরোনো ফরম্যাটে password থাকলে সেটা শুধু আপনার browser-এ থাকে।",
          },
          {
            heading: "Fair use, rate limit ও abuse",
            bullets: [
              "সবার জন্য সেবা চালু রাখতে IP অনুযায়ী rate limit আছে (প্রতি মিনিটে ৬০টি request, দিনে সর্বোচ্চ ১০০০টি)।",
              "অপব্যবহার দেখলে আমরা rate-limit করতে, IP block করতে বা access বন্ধ করতে পারি।",
              "আইনগতভাবে বৈধ অনুরোধ (lawful request) এলে আমরা সহযোগিতা করতে পারি।",
              "Abuse report করুন: xolvekart@gmail.com",
            ],
          },
          {
            heading: "কোনো guarantee নেই",
            body: "সেবাটি “as is” দেওয়া হয় — code আসবেই এমন কোনো guarantee নেই। Token expired হলে, Microsoft service বন্ধ থাকলে বা code না এলে CodeByXolve দায়ী নয়। Account lock বা ban হওয়ার ঝুঁকি সম্পূর্ণ ব্যবহারকারীর নিজের। গুরুত্বপূর্ণ account-এর জন্য অফিসিয়াল Outlook app/web ব্যবহার করাই ভালো।",
          },
          {
            heading: "অন্যান্য tool",
            body: "Temp Mail একটি তৃতীয় পক্ষের disposable mail service দিয়ে চলে (mail প্রায় ১ ঘণ্টা থাকে) — গুরুত্বপূর্ণ account-এ ব্যবহার করবেন না।",
          },
          {
            heading: "Microsoft-এর সাথে সম্পর্ক",
            body: "CodeByXolve Microsoft Corporation-এর পণ্য নয় এবং তাদের সাথে যুক্ত বা অনুমোদিত নয়। Outlook, Hotmail ও Microsoft নামগুলো তাদের নিজ নিজ মালিকের trademark।",
          },
          {
            heading: "শর্ত বদল",
            body: "প্রয়োজনে এই শর্ত বদলানো হতে পারে। বদলালে এই পেজেই নতুন version থাকবে; সেবা ব্যবহার চালিয়ে গেলে নতুন শর্ত মেনে নেওয়া হয়েছে বলে ধরা হবে।",
          },
        ],
      }}
      en={{
        title: "Terms of Use",
        intro: "By using CodeByXolve you agree to the terms below, written in plain language.",
        sections: [
          {
            heading: "What the service is",
            body: "CodeByXolve is a free public tool that uses the account line you provide to fetch verification codes from Hotmail/Outlook/Live mailboxes. No login or payment is required.",
          },
          {
            heading: "Only accounts you own or are authorized to access",
            bullets: [
              "Use only accounts you own, or accounts whose owner has explicitly authorized you to access them.",
              "Using another person's token or account without permission is strictly prohibited and may violate Microsoft's terms and applicable law.",
              "You are solely responsible for the accounts and tokens you submit and for all consequences of doing so; CodeByXolve is not liable.",
            ],
          },
          {
            heading: "Prohibited uses",
            bullets: [
              "Phishing, fraud, or impersonation.",
              "Facilitating account selling, buying, or trading.",
              "Sending spam, or collecting codes to enable spam.",
              "Circumventing or attempting to break any security measure.",
              "Accessing other people's accounts without permission, or stealing codes.",
            ],
          },
          {
            heading: "How tokens and passwords are handled",
            body: "Tokens are processed in memory only for the duration of your request — never stored, logged, or sold — and are discarded when the request ends. Your password is never sent to the server; in the legacy format it stays only in your browser.",
          },
          {
            heading: "Fair use, rate limits and abuse",
            bullets: [
              "To keep the service available for everyone there are per-IP rate limits (60 requests per minute, up to 1000 per day).",
              "We may rate-limit, block IPs, or suspend access where abuse is detected.",
              "We may cooperate with lawful requests from competent authorities.",
              "Report abuse: xolvekart@gmail.com",
            ],
          },
          {
            heading: "No guarantees",
            body: "The service is provided “as is”, with no guarantee that a code will arrive. CodeByXolve is not responsible for expired tokens, Microsoft outages, or missing codes. Any risk of account lock or ban is entirely the user's. For important accounts, prefer the official Outlook app/web.",
          },
          {
            heading: "Other tools",
            body: "Temp Mail runs through a third-party disposable mail service (mail lasts about 1 hour) — do not use it for important accounts.",
          },
          {
            heading: "Relationship with Microsoft",
            body: "CodeByXolve is not a Microsoft product and is not affiliated with or endorsed by Microsoft Corporation. Outlook, Hotmail and Microsoft are trademarks of their respective owners.",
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
