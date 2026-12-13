import type { Metadata } from "next";
import WordCounterTool from "@/components/tools/WordCounterTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/word-counter",
  title: "Word Counter \u2014 Count Words & Characters (Bangla + English)",
  description: "Free word counter for Bangla and English text: words, characters, sentences, paragraphs, reading time and keyword density. Runs in your browser — nothing is uploaded. শব্দ গণনা করুন ফ্রি।",
  keywords: ["word counter", "character counter", "count words", "keyword density", "শব্দ গণনা", "word count bangla"],
  appName: "CodeByXolve Word Counter",
  faqs: [
    { q: "Is my text sent to a server?", a: "No. All counting happens in your browser \u2014 your text is never sent anywhere or stored." },
    { q: "Does it count Bangla text correctly?", a: "Yes. Bangla words with conjuncts and vowel signs count as single words, and the danda counts as a sentence end." },
    { q: "How is reading time calculated?", a: "It assumes an average of 200 words per minute for reading and 130 for speaking." },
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
      <WordCounterTool />
    </>
  );
}
