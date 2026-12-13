import type { Metadata } from "next";
import OutlookCheckerTool from "@/components/tools/OutlookCheckerTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/outlook-checker",
  title: "Outlook Checker — Bulk Hotmail/Outlook Email Format ও MX যাচাই ফ্রি",
  description: "Free bulk Outlook/Hotmail checker: validate up to 300 addresses — syntax format, domain mail server (MX) records, disposable and role detection, grouped by provider. Honest results: Microsoft does not reveal live/disabled status, so no fake labels.",
  keywords: ["outlook checker", "hotmail checker", "outlook email checker", "bulk email validator", "mx record checker", "আউটলুক চেকার"],
  appName: "CodeByXolve Outlook / Hotmail Checker",
  faqs: [
    { q: "Can this tool tell if an Outlook account is live or disabled?", a: "No. Microsoft does not reveal any account's state to outsiders. This tool honestly checks address format and the domain's mail server (MX) records only, and never shows fake live/disabled labels." },
    { q: "What does valid format + MX found mean?", a: "The address is well-formed and its domain publishes mail server (MX) records. It does not prove that a mailbox with that exact name exists." },
    { q: "How many emails can I check at once?", a: "Up to 300 email addresses per check, free and without login." },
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
      <OutlookCheckerTool />
    </>
  );
}
