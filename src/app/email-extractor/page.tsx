import type { Metadata } from "next";
import EmailExtractorTool from "@/components/tools/EmailExtractorTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/email-extractor",
  title: "Email Extractor — Extract Email Addresses from Text Free",
  description: "Free email extractor: paste any text or upload a .txt file and pull out every email address into a clean, deduplicated list. Runs entirely in your browser — nothing is uploaded. টেক্সট থেকে ইমেইল বের করুন ফ্রি।",
  keywords: ["email extractor", "extract emails from text", "email address extractor", "find emails in text", "ইমেইল এক্সট্রাক্টর"],
  appName: "CodeByXolve Email Extractor",
  faqs: [
    { q: "Is my text sent to a server?", a: "No. Extraction runs entirely in your browser — neither the text nor the file leaves your device, and nothing is stored." },
    { q: "How many emails can it extract?", a: "Up to 10,000 unique addresses at a time. For more, split the text into parts." },
    { q: "Will invalid addresses be included?", a: "No. Only well-formed addresses like name@domain.com make the list." },
  ],
};

export const metadata: Metadata = toolMetadata(SEO);

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(toolJsonLd(SEO)) }}
      />
      <EmailExtractorTool />
    </>
  );
}
