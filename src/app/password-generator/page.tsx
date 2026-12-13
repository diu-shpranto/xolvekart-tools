import type { Metadata } from "next";
import PasswordGeneratorTool from "@/components/tools/PasswordGeneratorTool";
import { toolJsonLd, toolMetadata, type ToolSeo } from "@/lib/tool-seo";

const SEO: ToolSeo = {
  path: "/password-generator",
  title: "Password Generator \u2014 Strong Random Password Free",
  description: "Free strong password generator: 8–64 characters, lowercase/uppercase/digits/symbols, entropy strength meter. Generated in your browser with crypto.getRandomValues — never sent or stored. শক্তিশালী পাসওয়ার্ড তৈরি করুন ফ্রি।",
  keywords: ["password generator", "strong password generator", "random password", "secure password", "পাসওয়ার্ড জেনারেটর"],
  appName: "CodeByXolve Password Generator",
  faqs: [
    { q: "Are passwords sent to a server or stored?", a: "No. Passwords are generated in your browser with crypto.getRandomValues \u2014 never sent to a server and never stored." },
    { q: "How long should a password be?", a: "At least 16 characters with all character types for regular accounts. Over 100 bits of entropy counts as very strong." },
    { q: "What does exclude ambiguous do?", a: "It removes look-alike characters such as 0/O and 1/l/I, so reading or typing the password by hand is less error-prone." },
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
      <PasswordGeneratorTool />
    </>
  );
}
