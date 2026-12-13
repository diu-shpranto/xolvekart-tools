import type { Metadata } from "next";
import GmailCheckerTool from "@/components/GmailCheckerTool";
import { siteUrl } from "@/lib/site";

const TITLE = "Gmail Checker — Bulk Gmail Live, Verify, Disabled ও Email Check ফ্রি";
const DESCRIPTION =
  "Free Gmail checker and bulk email checker: check up to 300 addresses at once — Gmail live, verify or disabled status (from a third-party checking service), plus format, domain mail server (MX), disposable and role address detection. No login, grouped results with copy and TXT/Excel download.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "gmail checker",
    "gmail live checker",
    "check gmail live",
    "gmail disabled checker",
    "gmail verify checker",
    "bulk gmail checker",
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
      name: "CodeByXolve Gmail / Email Checker",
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
          name: "Can this Gmail checker tell if an account is live, disabled or needs verification?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Google does not reveal any account's state to outsiders, so live, verify and disabled status comes from a third-party checking service and can occasionally be wrong. Format and domain mail server (MX) checks are done directly. When no status is available, only the honest Valid/Invalid result is shown.",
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
