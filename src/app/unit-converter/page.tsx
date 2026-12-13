import type { Metadata } from "next";
import UnitConverterTool from "@/components/tools/UnitConverterTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/unit-converter",
  title: "Unit Converter \u2014 Length, Weight, Bigha-Katha, Temperature",
  description: "Free unit converter: length, weight, temperature, area including Bangladeshi bigha/katha/decimal, volume, speed and data — exact factors, instant results in your browser. একক রূপান্তর ফ্রি।",
  keywords: ["unit converter", "bigha to acre", "katha converter", "kg to pound", "celsius to fahrenheit", "একক রূপান্তর"],
  appName: "CodeByXolve Unit Converter",
  faqs: [
    { q: "How accurate is it?", a: "It uses exact international definition factors (e.g. 1 inch = 2.54 cm, 1 lb = 0.45359237 kg)." },
    { q: "Are bigha, katha and decimal included?", a: "Yes. Area includes Bangladeshi bigha (20 katha), katha and decimal/shotangsho, convertible with acre and square feet." },
    { q: "KB vs KiB?", a: "KB = 1000 bytes (storage-vendor math), KiB = 1024 bytes (computer math). Both are included." },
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
      <UnitConverterTool />
    </>
  );
}
