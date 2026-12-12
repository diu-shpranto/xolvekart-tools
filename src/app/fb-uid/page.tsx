import type { Metadata } from "next";
import FbUidTool from "@/components/FbUidTool";
import { siteUrl } from "@/lib/site";

const TITLE = "Facebook UID Finder — Profile Link থেকে UID বের করুন";
const DESCRIPTION =
  "Free Facebook UID extractor: paste a profile link (profile.php?id=, people/Name/UID, fb.com/UID) and get the numeric User ID instantly in your browser. No Facebook login, nothing stored. Username-only links are explained honestly — no fake or guessed UIDs.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "facebook uid finder",
    "fb uid check",
    "facebook user id finder",
    "find facebook uid from profile link",
    "profile.php id extractor",
    "facebook numeric id",
    "ফেসবুক UID বের করা",
    "ফেসবুক আইডি নম্বর",
  ],
  alternates: { canonical: "/fb-uid" },
  openGraph: {
    type: "website",
    title: TITLE,
    description: DESCRIPTION,
    url: `${siteUrl()}/fb-uid`,
    locale: "bn_BD",
    alternateLocale: ["en_US"],
  },
  twitter: {
    card: "summary",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function FbUidPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "XolveMail Facebook UID Finder",
    url: `${siteUrl()}/fb-uid`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    description: DESCRIPTION,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    inLanguage: ["bn", "en"],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <FbUidTool />
    </>
  );
}
