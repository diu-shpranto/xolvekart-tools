import type { Metadata } from "next";
import CurrencyConverterTool from "@/components/tools/CurrencyConverterTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/currency-converter",
  title: "Currency Converter \u2014 USD to BDT, Riyal, Dirham Live Rate",
  description: "Free currency converter with live rates: USD to BDT (Taka), SAR, AED, EUR, GBP, INR and more. Rates from open.er-api.com, updated daily — never fake rates. ডলার টাকা রেট লাইভ।",
  keywords: ["currency converter", "usd to bdt", "dollar to taka rate", "sar to bdt", "aed to bdt", "ডলার রেট"],
  appName: "CodeByXolve Currency Converter",
  faqs: [
    { q: "Where do rates come from?", a: "The free live-rate service at open.er-api.com, fetched directly by your browser. Rates update daily." },
    { q: "Can I exchange money at this exact rate?", a: "This is the mid-market rate. Banks and money exchanges add fees and margin, so the real rate will differ slightly." },
    { q: "What if rates fail to load?", a: "You will see an error with a retry button. We never show stale or invented rates." },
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
      <CurrencyConverterTool />
    </>
  );
}
