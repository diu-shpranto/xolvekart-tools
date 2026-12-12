import type { Metadata } from "next";
import TwoFactorTool from "@/components/TwoFactorTool";
import { SITE_NAME, siteUrl } from "@/lib/site";

const TITLE = "2FA Code Generator — Free TOTP Authenticator Online";
const DESCRIPTION =
  "Free online 2FA / TOTP code generator: paste a base32 secret key or otpauth:// link and get Google Authenticator-style 6-digit codes every 30 seconds. 100% client-side — your secret never leaves your browser, nothing is stored. বাংলা ও English।";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "2fa code generator",
    "totp generator online",
    "authenticator code generator",
    "google authenticator online",
    "otpauth generator",
    "2fa secret key code",
    "two factor authentication code",
    "২এফএ কোড জেনারেটর",
    "অথেন্টিকেটর কোড",
  ],
  alternates: { canonical: "/2fa" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${TITLE} — ${SITE_NAME}`,
    description: DESCRIPTION,
    url: `${siteUrl()}/2fa`,
    locale: "bn_BD",
    alternateLocale: ["en_US"],
  },
  twitter: {
    card: "summary",
    title: `${TITLE} — ${SITE_NAME}`,
    description: DESCRIPTION,
  },
};

const FAQS = [
  {
    q: "What is a 2FA / TOTP code?",
    a: "TOTP (Time-based One-Time Password, RFC 6238) is the technology behind apps like Google Authenticator. The secret key and the current time combine into a new 6-digit code every 30 seconds, used as a second check alongside your password.",
  },
  {
    q: "Is my secret key safe? Does it go to a server?",
    a: "No, it goes nowhere. This page computes codes from the secret inside your browser (WebCrypto HMAC). The secret is never sent to a server, never kept in localStorage and never logged. Refresh or close the tab and it is gone.",
  },
  {
    q: "Why doesn't my code match?",
    a: "The most common cause is a wrong device clock — TOTP depends on time, so keep automatic time sync on. Also check the full secret was copied correctly and that the account uses 6 digits / 30 seconds.",
  },
  {
    q: "Can I keep multiple accounts?",
    a: "Yes, add as many as you like — each code shows in its own card with a countdown. They live only in the tab's memory; after a refresh you paste them again. Use an authenticator app for permanent storage.",
  },
];

export default function TwoFactorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `${SITE_NAME} 2FA Code Generator`,
        url: `${siteUrl()}/2fa`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        description: DESCRIPTION,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        inLanguage: ["bn", "en"],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TwoFactorTool />
    </>
  );
}
