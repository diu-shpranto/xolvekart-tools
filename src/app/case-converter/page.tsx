import type { Metadata } from "next";
import CaseConverterTool from "@/components/tools/CaseConverterTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/case-converter",
  title: "Case Converter \u2014 UPPER, lower, Title, camelCase, snake_case",
  description: "Free case converter: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case and kebab-case — all at once, copy any. Runs in your browser.",
  keywords: ["case converter", "uppercase converter", "camelcase converter", "snake case", "title case converter"],
  appName: "CodeByXolve Case Converter",
  faqs: [
    { q: "Is my text sent to a server?", a: "No. Conversion happens entirely in your browser \u2014 your text is never sent anywhere or stored." },
    { q: "camelCase vs PascalCase?", a: "camelCase starts lowercase (myVariable); PascalCase capitalizes every word (MyVariable)." },
    { q: "Does it work on Bangla text?", a: "Bangla script has no letter case, so case conversion mainly applies to English text." },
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
      <CaseConverterTool />
    </>
  );
}
