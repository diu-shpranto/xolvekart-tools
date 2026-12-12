import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminLogout from "@/components/AdminLogout";
import { isConfigured, SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { turnstileEnabled } from "@/lib/human";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

/**
 * Optional admin page: local config status + security notes only.
 * No user data exists to show — tokens/codes are never stored.
 */
export default async function AdminPage() {
  if (!isConfigured()) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-12">
        <section className="xm-card p-5">
          <h1 className="mb-2 text-lg font-bold">⚙ Admin setup বাকি আছে</h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
            ADMIN_PASSWORD এবং SESSION_SECRET সেট করা নেই, তাই admin page বন্ধ আছে।
            Public tool ঠিকমতোই চলছে — admin শুধু config status দেখার জন্য।
            চালু করতে .env.example দেখে env সেট করে redeploy করুন।
          </p>
          <Link href="/" className="mt-4 inline-block text-sm font-bold" style={{ color: "var(--xm-primary)" }}>
            ← হোমে ফিরুন
          </Link>
        </section>
      </main>
    );
  }

  const cookieStore = await cookies();
  if (!verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)) {
    redirect("/login");
  }

  const rows: Array<[string, string]> = [
    ["Public tool", "Open — no login (homepage + /api/fetch)"],
    ["Site URL (canonical)", siteUrl()],
    ["NEXT_PUBLIC_SITE_URL set", process.env.NEXT_PUBLIC_SITE_URL ? "Yes" : "No — set before launch for SEO"],
    ["Turnstile human check", turnstileEnabled() ? "Enabled" : "Disabled (env keys not set)"],
    ["Google Analytics", process.env.NEXT_PUBLIC_GA_ID ? "Enabled" : "Not set"],
    ["Plausible", process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? "Enabled" : "Not set"],
    ["Rate limit /api/fetch", "60/min + 1000/day per IP, body cap 16 KB"],
    ["Stored user data", "None — tokens/codes/passwords never stored or logged"],
  ];

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">XolveMail Admin</h1>
          <p className="text-sm" style={{ color: "var(--xm-muted)" }}>
            Config status ও security note — কোনো user data নেই।
          </p>
        </div>
        <AdminLogout />
      </div>

      <section className="xm-card p-4 sm:p-5">
        <h2 className="mb-3 text-base font-extrabold">Config status</h2>
        <dl className="divide-y" style={{ borderColor: "var(--xm-border)" }}>
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-4 py-2.5 text-sm">
              <dt className="font-semibold">{label}</dt>
              <dd className="text-right" style={{ color: "var(--xm-muted)" }}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="xm-card mt-4 p-4 sm:p-5">
        <h2 className="mb-2 text-base font-extrabold">🔒 Security notes</h2>
        <ul className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--xm-muted)" }}>
          <li>✓ Password API-তে পাঠালেই reject; legacy password browser-এই drop হয়।</li>
          <li>✓ শুধু login.microsoftonline.com ও graph.microsoft.com call হয়; supplied client ID only, FOCI নেই।</li>
          <li>✓ Abuse বাড়লে Turnstile env key বসালেই human check চালু হবে।</li>
          <li>✓ Traffic plan: repo-র TRAFFIC.md দেখুন।</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/" className="xm-chip px-4 py-2 text-sm">Public tool</Link>
          <Link href="/docs" className="xm-chip px-4 py-2 text-sm">API Docs</Link>
          <Link href="/privacy" className="xm-chip px-4 py-2 text-sm">Privacy</Link>
          <Link href="/terms" className="xm-chip px-4 py-2 text-sm">Terms</Link>
        </div>
      </section>
    </main>
  );
}
