import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Hind_Siliguri, Inter } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, siteUrl } from "@/lib/site";
import dynamic from "next/dynamic";
import AwayReload from "@/components/AwayReload";

const PwaInstall = dynamic(() => import("@/components/PwaInstall"));
import "./globals.css";

const base = siteUrl();

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind",
  display: "swap",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: [
    "get code from outlook",
    "outlook get code",
    "get code outlook",
    "hotmail get code",
    "codebyxolve",
    "get verification code from outlook",
    "outlook verification code",
    "hotmail verification code",
    "get hotmail code",
    "outlook otp",
    "hotmail otp fetch",
    "hotmail code checker",
    "verification code extractor",
    "হটমেইল ভেরিফিকেশন কোড",
    "আউটলুক ওটিপি কোড",
  ],
  alternates: { canonical: "/" },
  verification: { google: "flFGSq8AWp82jtI1Zk-ChLG1rZL5Ps9J4Pg_iP7JBlU" },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  openGraph: {
    type: "website",
    siteName: "CodeByXolve — by XolveKart",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: base,
    locale: "bn_BD",
    alternateLocale: ["en_US"],
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "CodeByXolve — Get Code from Outlook & Hotmail" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/icons/icon-512.png"],
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d7a55",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  return (
    <html lang="bn" suppressHydrationWarning className={`${hindSiliguri.variable} ${inter.variable}`}>
      <head>
        {/* Apply stored theme/lang before first paint — refresh never flashes or auto-changes. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=JSON.parse(localStorage.getItem("xolvemail_prefs_v1")||"{}");var d=typeof p.dark==="boolean"?p.dark:window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark");if(p.lang)document.documentElement.lang=p.lang;}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": `${base}/#organization`,
                  name: "CodeByXolve",
                  alternateName: "CodeByXolve — by XolveKart",
                  url: base,
                  logo: `${base}/icons/icon-512.png`,
                  parentOrganization: { "@type": "Organization", name: "XolveKart" },
                },
                {
                  "@type": "WebSite",
                  "@id": `${base}/#website`,
                  name: "CodeByXolve",
                  url: base,
                  inLanguage: ["bn", "en"],
                  publisher: { "@id": `${base}/#organization` },
                },
              ],
            }),
          }}
        />
        {children}
        <AwayReload />
        <PwaInstall />
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        )}
        {plausibleDomain && (
          <Script
            defer
            data-domain={plausibleDomain}
            src="https://plausible.io/js/script.js"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
