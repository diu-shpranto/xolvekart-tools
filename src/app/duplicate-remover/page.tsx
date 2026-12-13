import type { Metadata } from "next";
import DuplicateRemoverTool from "@/components/tools/DuplicateRemoverTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/duplicate-remover",
  title: "Duplicate Remover — Remove Duplicate Lines from a List Free",
  description: "Free duplicate line remover: paste an email list or any list and remove duplicates instantly, with trim and ignore-case options. Runs in your browser, nothing is uploaded. ডুপ্লিকেট লাইন মুছুন ফ্রি।",
  keywords: ["duplicate remover", "remove duplicate lines", "dedupe list", "duplicate email remover", "ডুপ্লিকেট রিমুভার"],
  appName: "CodeByXolve Duplicate Remover",
  faqs: [
    { q: "Is my list sent to a server?", a: "No. Duplicate removal runs entirely in your browser — the list is never sent or stored anywhere." },
    { q: "Will the order change?", a: "No. Each line stays where it first appeared; only later duplicates are removed." },
    { q: "Best options for an email list?", a: "Keep trim and ignore-case on, so the same address typed with spaces or capitals still counts as a duplicate." },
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
      <DuplicateRemoverTool />
    </>
  );
}
