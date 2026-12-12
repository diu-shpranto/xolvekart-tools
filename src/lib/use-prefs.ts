"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "./i18n";

export const PREFS_KEY = "xolvemail_prefs_v1";

interface Prefs {
  lang?: Lang;
  dark?: boolean;
}

function readPrefs(): Prefs {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Prefs;
  } catch {
    return {};
  }
}

function writePrefs(patch: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...readPrefs(), ...patch }));
  } catch {
    /* ignore */
  }
}

/**
 * Shared language + theme state.
 * - Stored choice wins; system preference is only the first-visit default.
 * - The inline script in layout.tsx applies the stored theme before paint,
 *   so refresh never flashes or auto-changes theme.
 * - Toggles write to localStorage immediately; mount never overwrites prefs
 *   with defaults (the old bug).
 */
export function usePrefs() {
  const [lang, setLangState] = useState<Lang>("bn");
  const [dark, setDarkState] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    const prefs = readPrefs();
    const initialDark =
      typeof prefs.dark === "boolean"
        ? prefs.dark
        : window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
    if (prefs.lang) setLangState(prefs.lang);
    setDarkState(initialDark);
    document.documentElement.classList.toggle("dark", initialDark);
    if (prefs.lang) document.documentElement.lang = prefs.lang;
    hydrated.current = true;
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    writePrefs({ lang: next });
  }, []);

  const setDark = useCallback((next: boolean) => {
    setDarkState(next);
    document.documentElement.classList.toggle("dark", next);
    writePrefs({ dark: next });
  }, []);

  return { lang, dark, setLang, setDark, hydrated };
}
