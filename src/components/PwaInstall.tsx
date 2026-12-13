"use client";

import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "xolvemail-pwa-dismissed";

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

/**
 * Registers the service worker (production only) and shows a small,
 * dismissible install pill when the browser offers installation
 * (beforeinstallprompt), or a short Add-to-Home-Screen hint on iOS.
 * Sits above the mobile bottom nav; bottom-right on desktop.
 */
export default function PwaInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true); // hidden until checked

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* PWA is progressive enhancement — never break the page */
      });
    }

    if (isStandalone() || localStorage.getItem(DISMISS_KEY) === "1") return;
    setDismissed(false);
    if (isIos()) setShowIosHint(true);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setShowIosHint(false);
      setDismissed(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode — dismissal just won't persist */
    }
    setDismissed(true);
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    if (outcome === "accepted") setDismissed(true);
  }, [deferred]);

  if (dismissed || (!deferred && !showIosHint)) return null;

  const bn =
    typeof document !== "undefined" && document.documentElement.lang.startsWith("bn");

  return (
    <div
      // Mobile bottom offset clears the ~56px bottom nav + safe area.
      className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border py-1.5 pr-1.5 pl-3.5 shadow-lg md:inset-x-auto md:right-6 md:bottom-6 md:mx-0"
      style={{
        // Inline: globals.css `body > *` (unlayered) would otherwise
        // override Tailwind's layered .fixed/.z-50 for this body child.
        position: "fixed",
        zIndex: 50,
        background: "var(--xm-card)",
        borderColor: "var(--xm-border)",
        color: "var(--xm-ink)",
      }}
      role="complementary"
      aria-label={bn ? "অ্যাপ ইনস্টল করুন" : "Install app"}
    >
      <span className="min-w-0 text-[13px] leading-tight font-semibold">
        {deferred
          ? bn
            ? "CodeByXolve অ্যাপ ইনস্টল করুন"
            : "Install the CodeByXolve app"
          : bn
            ? "Share → Add to Home Screen"
            : "Share → Add to Home Screen"}
      </span>
      {deferred && (
        <button
          type="button"
          onClick={install}
          className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold whitespace-nowrap"
          style={{ background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }}
        >
          {bn ? "ইনস্টল" : "Install"}
        </button>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label={bn ? "বন্ধ করুন" : "Dismiss"}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base leading-none"
        style={{ color: "var(--xm-muted)" }}
      >
        ×
      </button>
    </div>
  );
}
