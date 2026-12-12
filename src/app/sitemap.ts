import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/temp-mail`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/2fa`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/fb-uid`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/gmail-checker`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];
}
