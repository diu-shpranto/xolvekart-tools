import type { Metadata } from "next";
import MxCheckerTool from "@/components/tools/MxCheckerTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/mx-checker",
  title: "MX Checker — Domain Mail Server (MX Record) Lookup Free",
  description: "Free MX record checker: look up any domain's mail servers and priorities, up to 50 domains at once. Honest results — a failed DNS lookup is shown as unknown, never as no MX. MX রেকর্ড চেক করুন ফ্রি।",
  keywords: ["mx checker", "mx record lookup", "mx lookup", "mail server checker", "dns mx check", "এমএক্স চেকার"],
  appName: "CodeByXolve MX Record Checker",
  faqs: [
    { q: "What is an MX record?", a: "An MX (Mail Exchange) record is the mail server address a domain publishes in DNS, used by sending servers to deliver mail." },
    { q: "What does no MX mean?", a: "The domain publishes no mail server, so mail sent there will bounce." },
    { q: "What does the priority number mean?", a: "Lower is tried first; higher priorities are backups if the main server is unavailable." },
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
      <MxCheckerTool />
    </>
  );
}
