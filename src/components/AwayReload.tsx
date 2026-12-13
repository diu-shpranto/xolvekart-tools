"use client";

import { useEffect } from "react";
import { awayDecision, isBusy } from "@/lib/away-reload";

const KEY = "codebyxolve_hidden_at";

/**
 * If the user leaves the page (tab switch / app switch / screen off)
 * for more than 5 minutes, reload once on return so they always get
 * the freshest version. Away 5 minutes or less: never reload.
 * Timestamp lives in sessionStorage so it survives the page being
 * frozen/discarded by mobile browsers; it is cleared before reload
 * so there can never be a reload loop.
 */
export default function AwayReload() {
  useEffect(() => {
    const markHidden = () => {
      try {
        sessionStorage.setItem(KEY, String(Date.now()));
      } catch {
        /* ignore */
      }
    };
    const onVisible = () => {
      let hiddenAt: number | null = null;
      try {
        const raw = sessionStorage.getItem(KEY);
        hiddenAt = raw ? Number(raw) : null;
        sessionStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      if (awayDecision(hiddenAt, Date.now(), isBusy()) === "reload") {
        window.location.reload();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") markHidden();
      else onVisible();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", markHidden);
    window.addEventListener("pageshow", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", markHidden);
      window.removeEventListener("pageshow", onVisible);
    };
  }, []);
  return null;
}
