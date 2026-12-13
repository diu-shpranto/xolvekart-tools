import type { Metadata } from "next";
import { siteUrl } from "./site";

/**
 * Shared SEO builders for tool pages, matching the hand-written
 * metadata + JSON-LD on /temp-mail.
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
      siteName: "CodeByXolve — by XolveKart",
      images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: seo.appName }],
    },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: ["/icons/icon-512.png"] },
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
      author: { "@type": "Organization", name: "CodeByXolve", url: base },
      isAccessibleForFree: true,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "CodeByXolve", item: base },
        { "@type": "ListItem", position: 2, name: seo.appName, item: `${base}${seo.path}` },
      ],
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
