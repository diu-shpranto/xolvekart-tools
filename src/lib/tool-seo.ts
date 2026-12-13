import type { Metadata } from "next";
import { siteUrl } from "./site";

/**
 * Shared SEO builders for tool pages, matching the hand-written
 * metadata + JSON-LD on /gmail-checker and /temp-mail.
 */

export interface ToolSeo {
  path: string;
  title: string;
  description: string;
  keywords: string[];
  appName: string;
  faqs: Array<{ q: string; a: string }>;
}

export function toolMetadata(seo: ToolSeo): Metadata {
  const url = `${siteUrl()}${seo.path}`;
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical: seo.path },
    openGraph: {
      type: "website",
      title: seo.title,
      description: seo.description,
      url,
      locale: "bn_BD",
      alternateLocale: ["en_US"],
    },
    twitter: { card: "summary", title: seo.title, description: seo.description },
  };
}

export function toolJsonLd(seo: ToolSeo) {
  const base = siteUrl();
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: seo.appName,
      url: `${base}${seo.path}`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      description: seo.description,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      inLanguage: ["bn", "en"],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: seo.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ];
}
