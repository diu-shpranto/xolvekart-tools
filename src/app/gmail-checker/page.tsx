import type { Metadata } from "next";
import GmailCheckerTool from "@/components/GmailCheckerTool";
import { siteUrl } from "@/lib/site";

const TITLE = "Gmail Checker — Bulk Email Checker: Format ও MX যাচাই ফ্রি";
const DESCRIPTION =
  "Free bulk email checker: validate up to 300 email addresses at once — syntax format, domain mail server (MX) records, disposable domain and role address detection. Honest results only: Gmail disabled/verify status is not exposed by Google, so no fake labels.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "gmail checker",
    "email checker",
    "bulk email validator",
    "email format checker",
    "mx record checker",
    "disposable email checker",
    "verify email address",
    "ইমেইল যাচাই",
    "জিমেইল চেকার",
  ],
  alternates: { canonical: "/gmail-checker" },
  openGraph: {
    type: "website",
    title: TITLE,
    description: DESCRIPTION,
    url: `${siteUrl()}/gmail-checker`,
    locale: "bn_BD",
    alternateLocale: ["en_US"],
  },
  twitter: {
    card: "summary",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function GmailCheckerPage() {
  const base = siteUrl();
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "XolveInbox Gmail / Email Checker",
      url: `${base}/gmail-checker`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      description: DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      inLanguage: ["bn", "en"],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Can this tool tell if a Gmail account is disabled or needs verification?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Google does not reveal any account's state (active, disabled, or verification required) to outsiders. This tool honestly checks address format and the domain's mail server (MX) records only, and never shows fake disabled/verify labels.",
          },
        },
        {
          "@type": "Question",
          name: "What does valid format + MX found mean?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "The address is well-formed and its domain publishes mail server (MX) records. It does not prove that a mailbox with that exact name exists.",
          },
        },
        {
          "@type": "Question",
          name: "How many emails can I check at once?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Up to 300 email addresses per check, free and without login.",
          },
        },
      ],
    },
  ];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GmailCheckerTool />
    </>
  );
}
