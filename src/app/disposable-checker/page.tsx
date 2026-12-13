import type { Metadata } from "next";
import DisposableCheckerTool from "@/components/tools/DisposableCheckerTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/disposable-checker",
  title: "Disposable Email Checker — Throwaway Email Domain যাচাই ফ্রি",
  description: "Free disposable email checker: paste up to 500 emails or domains and flag known throwaway/disposable domains like mailinator and 10minutemail, then copy the clean list. Runs in your browser. ডিসপোজেবল ইমেইল চেকার।",
  keywords: ["disposable email checker", "throwaway email checker", "temp mail checker", "fake email checker", "ডিসপোজেবল ইমেইল চেকার"],
  appName: "CodeByXolve Disposable Email Checker",
  faqs: [
    { q: "Why are disposable emails a problem?", a: "They vanish after minutes or hours, so signups made with them can never receive password resets or important mail." },
    { q: "Does clean mean the address is definitely good?", a: "No. Clean only means the domain is not on the built-in known disposable list." },
    { q: "Is my list sent to a server?", a: "No. The check runs entirely in your browser." },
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
      <DisposableCheckerTool />
    </>
  );
}
