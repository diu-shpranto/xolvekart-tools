import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/temp-mail`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/gmail-checker`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/outlook-checker`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/email-extractor`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/mx-checker`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/disposable-checker`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/duplicate-remover`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/password-generator`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/qr-generator`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/currency-converter`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/unit-converter`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/word-counter`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/case-converter`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];
}
