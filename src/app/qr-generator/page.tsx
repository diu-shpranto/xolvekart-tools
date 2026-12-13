import type { Metadata } from "next";
import QrGeneratorTool from "@/components/tools/QrGeneratorTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/qr-generator",
  title: "QR Code Generator \u2014 Free QR Maker, Download PNG",
  description: "Free QR code generator: turn any text or URL into a QR code in your browser, choose size and error correction, download PNG or copy the image. Nothing is sent to a server. QR কোড তৈরি করুন ফ্রি।",
  keywords: ["qr code generator", "qr maker", "create qr code", "qr code download png", "QR কোড জেনারেটর"],
  appName: "CodeByXolve QR Code Generator",
  faqs: [
    { q: "Is my text sent to a server?", a: "No. The QR code is generated in your browser \u2014 your text or link is never sent anywhere or stored." },
    { q: "Does the QR code expire?", a: "No. The data lives inside the QR itself with no middleman link, so there is no expiry." },
    { q: "Which error-correction level should I pick?", a: "M is enough for everyday use. Choose Q or H if you overlay a logo or the print may get damaged." },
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
      <QrGeneratorTool />
    </>
  );
}
