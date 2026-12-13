import type { Metadata } from "next";
import TempMail from "@/components/TempMail";
import { siteUrl } from "@/lib/site";

const TITLE = "Temp Mail — Free Disposable Email Address, No Login";
const DESCRIPTION =
  "Free temporary email address in one click. Receive verification codes and read mail instantly, no signup. Address and mail auto-delete after about 1 hour. অস্থায়ী ইমেইল ঠিকানা ফ্রি।";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "temp mail",
    "temporary email",
    "disposable email",
    "fake email generator",
    "temporary email address",
    "অস্থায়ী ইমেইল",
    "temp mail bangla",
  ],
  alternates: { canonical: "/temp-mail" },
  openGraph: {
    type: "website",
    title: `${TITLE} | CodeByXolve`,
    description: DESCRIPTION,
    url: `${siteUrl()}/temp-mail`,
    locale: "bn_BD",
    alternateLocale: ["en_US"],
  },
  twitter: { card: "summary", title: `${TITLE} | CodeByXolve`, description: DESCRIPTION },
};

export default function TempMailPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "CodeByXolve Temp Mail",
        url: `${siteUrl()}/temp-mail`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        description: DESCRIPTION,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        inLanguage: ["bn", "en"],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "How long does temp mail last?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "The third-party service deletes mail after about 1 hour. Take your verification code within that window.",
            },
          },
          {
            "@type": "Question",
            name: "Is temp mail free? Do I need to log in?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Completely free, with no login or signup. An address is created as soon as the page opens.",
            },
          },
          {
            "@type": "Question",
            name: "Does CodeByXolve store my temp mail?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. Mail passes through the third-party disposable mail service and stays with them for about 1 hour. CodeByXolve stores no mail and no addresses.",
            },
          },
        ],
      },
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TempMail />
    </>
  );
}
