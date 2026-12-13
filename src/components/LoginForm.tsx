"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STRINGS, type Lang } from "@/lib/i18n";

export default function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("bn");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = STRINGS[lang];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) throw new Error("login failed");
      router.replace("/admin");
      router.refresh();
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-xl"
            style={{ background: "var(--xm-primary)", color: "var(--xm-primary-ink)" }}
            aria-hidden
          >
            ✉
          </div>
          <div>
            <h1 className="text-xl font-extrabold leading-tight">CodeByXolve</h1>
            <p className="text-sm" style={{ color: "var(--xm-muted)" }}>
              {t.tagline}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === "bn" ? "en" : "bn")}
          className="xm-chip px-3 py-1.5 text-sm"
          aria-label="Language"
        >
          {lang === "bn" ? "EN" : "বাং"}
        </button>
      </div>

      <section className="xm-card p-5">
        {!configured ? (
          <>
            <h2 className="mb-2 text-lg font-bold">⚙ {t.setupTitle}</h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
              {t.setupBody}
            </p>
            <pre
              className="mt-4 overflow-x-auto rounded-xl p-3 text-xs"
              style={{ background: "var(--xm-bg)", border: "1px solid var(--xm-border)" }}
            >
              {`ADMIN_PASSWORD=...\nSESSION_SECRET=...`}
            </pre>
          </>
        ) : (
          <form onSubmit={submit}>
            <h2 className="text-lg font-bold">{t.loginTitle}</h2>
            <p className="mb-4 mt-1 text-sm" style={{ color: "var(--xm-muted)" }}>
              {t.loginHint}
            </p>
            <label className="mb-1 block text-sm font-semibold" htmlFor="admin-password">
              {t.password}
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="xm-input w-full px-4 py-3 text-base"
              required
            />
            {error && (
              <p className="mt-3 text-sm font-semibold" style={{ color: "var(--xm-danger)" }} role="alert">
                {t.loginError}
              </p>
            )}
            <button type="submit" disabled={busy} className="xm-btn-primary mt-5 w-full py-3.5 text-base">
              {busy ? "…" : t.login}
            </button>
          </form>
        )}
      </section>

      <p className="mt-5 text-center text-xs leading-relaxed" style={{ color: "var(--xm-muted)" }}>
        🔒 {t.securityBody}
      </p>
      <p className="mt-3 text-center">
        <a href="/" className="text-sm font-bold" style={{ color: "var(--xm-primary)" }}>
          {t.backHome}
        </a>
      </p>
    </main>
  );
}
