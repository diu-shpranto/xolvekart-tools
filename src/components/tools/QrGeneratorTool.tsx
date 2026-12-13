"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { STRINGS, type Lang } from "@/lib/i18n";
import ToolShell, { toolShellCopy } from "@/components/ToolShell";
import { ToolCard } from "@/components/tool-shared";

type EcLevel = "L" | "M" | "Q" | "H";
const SIZES = [256, 512, 1024] as const;

const COPY = {
  bn: {
    badge: "ফ্রি · Login লাগবে না · Browser-এই তৈরি হয়",
    title: "QR Code Generator",
    intro:
      "যেকোনো text বা link থেকে QR code বানান — পুরোটাই আপনার browser-এ, কোনো server-এ পাঠানো হয় না। PNG download বা image copy করুন।",
    inputLabel: "Text বা URL",
    placeholder: "যেমন: https://example.com বা যেকোনো লেখা…",
    size: "Size (PNG)",
    ec: "Error correction",
    ecHint: "বেশি level = ছবি কিছুটা নষ্ট হলেও scan হবে, তবে code ঘন হবে।",
    download: "PNG download",
    copyImage: "Image copy",
    empty: "বামে text বা link লিখলেই QR code এখানে আসবে।",
    tooLong: "Text অনেক লম্বা — এই error-correction level-এ QR-এ ধরছে না। ছোট করুন বা level কমান।",
    copyFail: "এই browser-এ image copy হচ্ছে না — PNG download করে নিন।",
    howTitle: "কীভাবে ব্যবহার করবেন",
    how: [
      { title: "১. Text / link লিখুন", body: "Website link, phone number, Wi-Fi তথ্য — যেকোনো text লিখুন, QR নিজে তৈরি হবে।" },
      { title: "২. Size বাছুন", body: "Print-এর জন্য বড় size (1024) ভালো। Logo বসালে error correction H ব্যবহার করুন।" },
      { title: "৩. Download / copy করুন", body: "PNG download করে poster, card বা post-এ বসান, অথবা image সরাসরি copy করুন।" },
    ],
    faqs: [
      { q: "আমার text কি server-এ পাঠানো হয়?", a: "না। QR code আপনার browser-এই তৈরি হয় — text বা link কোথাও পাঠানো বা সংরক্ষণ করা হয় না।" },
      { q: "QR code-এর মেয়াদ শেষ হয় কি?", a: "না। এই QR-এ তথ্য সরাসরি থাকে, কোনো মাঝখানের link নেই — তাই মেয়াদও নেই, যতদিন ছবিটা আছে ততদিন scan হবে।" },
      { q: "কোন error-correction level নেব?", a: "সাধারণ ব্যবহারে M যথেষ্ট। QR-এর উপর logo বসালে বা print নষ্ট হওয়ার আশঙ্কা থাকলে Q বা H নিন।" },
    ],
  },
  en: {
    badge: "Free · No login · Generated in your browser",
    title: "QR Code Generator",
    intro:
      "Turn any text or link into a QR code — entirely in your browser, nothing is sent to a server. Download the PNG or copy the image.",
    inputLabel: "Text or URL",
    placeholder: "e.g. https://example.com or any text…",
    size: "Size (PNG)",
    ec: "Error correction",
    ecHint: "Higher level = still scans when partly damaged, but the code gets denser.",
    download: "Download PNG",
    copyImage: "Copy image",
    empty: "Type text or a link on the left and the QR code will appear here.",
    tooLong: "Text is too long for a QR code at this error-correction level. Shorten it or lower the level.",
    copyFail: "Image copy is not available in this browser — download the PNG instead.",
    howTitle: "How to use",
    how: [
      { title: "1. Enter text / link", body: "A website link, phone number, Wi-Fi details — any text works, the QR builds itself." },
      { title: "2. Pick a size", body: "Use a large size (1024) for print. If you overlay a logo, use error correction H." },
      { title: "3. Download / copy", body: "Download the PNG for a poster, card or post, or copy the image directly." },
    ],
    faqs: [
      { q: "Is my text sent to a server?", a: "No. The QR code is generated in your browser — your text or link is never sent anywhere or stored." },
      { q: "Does the QR code expire?", a: "No. The data lives inside the QR itself with no middleman link, so there is no expiry — it scans as long as the image exists." },
      { q: "Which error-correction level should I pick?", a: "M is enough for everyday use. Choose Q or H if you overlay a logo or the print may get damaged." },
    ],
  },
} as const;

function Inner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const t = STRINGS[lang];
  const [input, setInput] = useState("https://codebyxolve.netlify.app");
  const [size, setSize] = useState<number>(512);
  const [ec, setEc] = useState<EcLevel>("M");
  const [dataUrl, setDataUrl] = useState("");
  const [error, setError] = useState("");
  const [copyNote, setCopyNote] = useState("");
  const [imgCopied, setImgCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const text = input.trim();
    if (!text) {
      setDataUrl("");
      setError("");
      return;
    }
    QRCode.toDataURL(text, {
      width: size,
      margin: 2,
      errorCorrectionLevel: ec,
      color: { dark: "#111111", light: "#ffffff" },
    })
      .then((url) => {
        if (cancelled) return;
        setDataUrl(url);
        setError("");
      })
      .catch(() => {
        if (cancelled) return;
        setDataUrl("");
        setError(c.tooLong);
      });
    return () => {
      cancelled = true;
    };
  }, [input, size, ec, c.tooLong]);

  function download() {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `codebyxolve-qr-${size}.png`;
    a.click();
  }

  async function copyImage() {
    setCopyNote("");
    try {
      const blob = await (await fetch(dataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setImgCopied(true);
      setTimeout(() => setImgCopied(false), 1600);
    } catch {
      setCopyNote(c.copyFail);
    }
  }

  return (
    <div className="xm-workspace grid items-start gap-3 lg:gap-4 lg:grid-cols-2">
      <ToolCard title="qr-generator — input">
        <label htmlFor="qr-input" className="mb-2 block text-sm font-bold">
          {c.inputLabel}
        </label>
        <textarea
          id="qr-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          rows={4}
          className="xm-input xm-mono w-full resize-y p-3 text-[13px] leading-relaxed max-lg:h-[84px]"
        />
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 lg:mt-4 lg:gap-3">
          <div>
            <label htmlFor="qr-size" className="mb-1.5 block text-sm font-bold">
              {c.size}
            </label>
            <select
              id="qr-size"
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="xm-input w-full px-3 py-2 text-sm"
            >
              {SIZES.map((s) => (
                <option key={s} value={s}>
                  {s} × {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="qr-ec" className="mb-1.5 block text-sm font-bold">
              {c.ec}
            </label>
            <select
              id="qr-ec"
              value={ec}
              onChange={(e) => setEc(e.target.value as EcLevel)}
              className="xm-input w-full px-3 py-2 text-sm"
            >
              <option value="L">L — 7%</option>
              <option value="M">M — 15%</option>
              <option value="Q">Q — 25%</option>
              <option value="H">H — 30%</option>
            </select>
          </div>
        </div>
        <p className="mt-2 hidden text-xs sm:block" style={{ color: "var(--xm-muted)" }}>
          {c.ecHint}
        </p>
        {error && (
          <p className="mt-3 text-sm font-semibold" style={{ color: "var(--xm-danger)" }}>
            {error}
          </p>
        )}
      </ToolCard>

      <ToolCard title="qr-generator — preview">
        <div className="flex flex-col items-center">
          {dataUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- client-generated data URL */}
              <img
                src={dataUrl}
                alt="QR code"
                width={240}
                height={240}
                className="max-w-full rounded-xl max-lg:h-[128px] max-lg:w-[128px]"
                style={{ border: "1px solid var(--xm-border)", background: "#fff" }}
              />
              <div className="mt-2.5 flex flex-wrap justify-center gap-2 lg:mt-4">
                <button type="button" onClick={download} className="xm-btn-primary px-4 py-2 text-sm">
                  ⬇ {c.download}
                </button>
                <button type="button" onClick={() => void copyImage()} className="xm-sm-btn">
                  {imgCopied ? `✓ ${t.copied}` : `⧉ ${c.copyImage}`}
                </button>
              </div>
              {copyNote && (
                <p className="mt-2 text-center text-xs" style={{ color: "var(--xm-muted)" }}>
                  {copyNote}
                </p>
              )}
            </>
          ) : (
            <p className="py-10 text-center text-sm" style={{ color: "var(--xm-muted)" }}>
              {error || c.empty}
            </p>
          )}
        </div>
      </ToolCard>
    </div>
  );
}

export default function QrGeneratorTool() {
  return (
    <ToolShell current="/qr-generator" {...toolShellCopy(COPY.bn, COPY.en)}>
      {({ lang }) => <Inner lang={lang} />}
    </ToolShell>
  );
}
