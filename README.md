# CodeByXolve

**Public, free, mobile-first tool** to fetch Outlook / Hotmail / Live
verification codes (OTP) from mailboxes **you own or are authorized to
access** — no login, built for traffic:

- **Public homepage + public API** (`POST /api/fetch`, docs at `/docs`) —
  anyone can use it, like the reference tools, but safer.
- **No passwords, ever.** The legacy `email|password|token|client_id` format
  is accepted for convenience, but the password field is dropped **in the
  browser** before any network call, and the API rejects any request that
  contains a `password` field (`400 password_not_accepted`).
- **Nothing stored.** Refresh tokens and codes exist only in memory for the
  duration of one request; never logged. History (browser localStorage)
  keeps metadata only: time, masked email, status, sender domain.
- **Only Microsoft is called** (`login.microsoftonline.com`,
  `graph.microsoft.com`), using **only the `client_id` supplied with the
  token** — no FOCI or other client IDs.
- **SEO/landing built in:** keyword H1, How-to / Why-safe / Features / FAQ
  sections (BN default + EN toggle), meta/OG/Twitter, canonical from
  `NEXT_PUBLIC_SITE_URL`, `sitemap.xml`, `robots.txt`, JSON-LD
  (WebApplication + FAQPage), `/privacy`, `/terms`, `/docs` pages, share
  buttons, related-tools (coming soon) section.
- **Abuse protection:** per-IP rate limits (60/min + 1000/day), 16 KB body
  cap, strict input schema, security headers (CSP, HSTS, frame denial…),
  optional Cloudflare Turnstile human check.
- **Optional `/admin` page** (config status + security notes, no user data)
  behind `ADMIN_PASSWORD` + `SESSION_SECRET`. Without those env vars the
  admin page shows a setup note and the public tool works regardless.

Design: "D · Mobile Quick" — green (`#0d7a55`) on `#eef7f2`, white 20px
cards, big code tiles, bottom nav on mobile, Bangla default with EN toggle,
dark/light theme.

Traffic launch plan: see [TRAFFIC.md](TRAFFIC.md).

## How it works

1. Paste one account per line (max 50) — no login needed:
   - New: `email|refresh_token|client_id`
   - Legacy: `email|password|refresh_token|client_id` (password dropped in
     the browser, with a visible warning)
2. Optional filters: sender keyword, time window (10 min / 1 hour / today /
   all), and "wait for code" polling (every 15s, up to 2 minutes).
3. The server exchanges the refresh token at Microsoft's token endpoint
   (consumers tenant, `Mail.Read` + `offline_access`), reads the newest 20
   inbox messages via Microsoft Graph, extracts the verification code
   (platform patterns + keyword scoring + false-positive guards), and falls
   back to the Junk folder once if no code is found.
4. Results show as big code tiles: copy button, sender, subject, time ago,
   confidence, source folder, and a plain-text email preview (never raw HTML).

Bulk runs use concurrency 4 with live progress, cancel, retry-failed-only,
and copy-failed-lines.

## Public API

`POST /api/fetch` — one account per request, JSON in/out, no API key.
Full reference with examples: the `/docs` page. Limits: 60 requests/min and
1000/day per IP, 16 KB max body. If Turnstile is enabled, verify once in
the web UI first (a 30-minute human-pass cookie is set).

## Run locally

Requirements: Node.js 20+. No env vars are required for the public tool.

```bash
cd xolvemail
npm install
cp .env.example .env.local   # optional; edit values you want
npm run dev                  # http://localhost:3000
```

### Environment variables (all optional)

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Real public URL for canonical/OG/sitemap. **Set before launch.** |
| `ADMIN_PASSWORD` | Password for the optional `/admin` page. Long and unique. |
| `SESSION_SECRET` | Random secret signing the admin session cookie (`openssl rand -hex 32`). |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` | Set **both** to enable the Cloudflare Turnstile human check. Unset = no captcha. |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 ID; script loads only if set. |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | Plausible domain; script loads only if set. |
| `SONJJ_API_KEY` | Optional paid provider (Sonjj) for real Gmail/Outlook live/verify/disabled status in the Gmail Checker. Server-side only, never sent to the browser; per-request credit cap in code. Unset = free format+MX check only. |
| `SONJJ_API_URL` | Optional override for the Sonjj check endpoint. |
| `GMAIL_CHECK_API_KEY` | Optional free third-party Gmail status API key (NETNIT, netnit.net) for live/verify/disabled/unregistered groups via POST https://apikey.netnit.net/deepcheck. Create the key in your NETNIT account (Developer > Create API Keys); free tier 1,000 credits/day. Server-side only. Unset = format+MX Valid only. |
| `GMAIL_CHECK_API_BASE` | Optional override for the NETNIT API base (default `https://apikey.netnit.net`). |
| `GMAIL_CHECK_API_URL` | Optional full endpoint override (wins over base). |

`.env.local` is gitignored — never commit real values.

## Tests & build

```bash
npm test        # vitest: parser (incl. password-drop proof) + OTP extractor
npm run build   # production build
npm start       # run the production build locally
```

## Deploy to Vercel (when approved)

1. Push this folder to a GitHub repo (or import the folder in Vercel).
2. Vercel → New Project → import the repo. Framework preset: **Next.js**
   (auto-detected). No build settings to change.
3. Project Settings → Environment Variables: set `NEXT_PUBLIC_SITE_URL` to
   the real domain; optionally `ADMIN_PASSWORD`, `SESSION_SECRET`, Turnstile
   keys, analytics ID.
4. Add your domain/subdomain in Project Settings → Domains, then deploy.
5. Open the production URL — the tool should work **without login**.
   Then follow TRAFFIC.md (Search Console, sitemap submit, promotion).

Notes:

- The in-memory rate limiter is per server instance. On Vercel serverless
  that means limits are approximate across instances — acceptable for launch;
  move to Redis (e.g. Upstash) if abuse or traffic grows.
- IP comes from `x-forwarded-for` (set by Vercel's proxy). Behind another
  proxy, make sure that header is trustworthy or limits can be spoofed.
- Admin session cookie is `httpOnly`, `SameSite=Lax`, `Secure` in
  production, 7-day expiry. Human-pass cookie: 30 minutes.

## Security boundaries

- Only use mailboxes you own or are explicitly authorized to access
  (stated on the homepage, Privacy and Terms pages).
- A refresh token is effectively long-lived mailbox access. This app never
  stores or logs tokens/codes/passwords, but users should treat pasted
  lines as secrets.
- The API schema is strict — unknown fields (including `password`) are
  rejected with `400`. Body cap 16 KB; token/client ID length caps;
  email domain sanity check.
- Email previews are plain text only; raw HTML from a mailbox is never
  rendered.
- Not affiliated with Microsoft (stated in footer, Privacy, Terms).

## Roadmap

- **Connected mailbox mode:** "Connect Outlook" via your own Azure app
  registration (OAuth consent, scopes `openid profile offline_access
  User.Read Mail.Read`), refresh token stored AES-256-GCM encrypted,
  disconnect deletes the token immediately. The Accounts tab is an honest
  placeholder for this today.
- Tools suite expansion (order in TRAFFIC.md): Temp Mail → 2FA Generator →
  FB UID Check. Homepage already shows them as "coming soon" (no fake links).
- Redis rate limiting + queue-based bulk if traffic/abuse grows.
- Optional accounts/plans only if a paid tier is ever wanted — the free
  public tool stays login-free for traffic.

## Project structure

```
src/
  app/
    page.tsx              Public homepage (tool + landing sections + JSON-LD)
    privacy/ terms/ docs/ Public info pages (BN/EN)
    admin/page.tsx        Optional admin config status (protected)
    login/page.tsx        Admin login / setup screen
    sitemap.ts robots.ts  SEO routes
    api/fetch/route.ts    Public API, one mailbox per request, strict schema
    api/human/route.ts    Turnstile verify -> human-pass cookie
    api/login|logout      Admin session
  components/
    Dashboard.tsx         Mobile Quick UI + landing sections
    InfoPage.tsx          Shared shell for privacy/terms/docs
    LoginForm.tsx  AdminLogout.tsx
  lib/
    parser.ts             Credential-line parser (browser-side password drop)
    extractor.ts          Pure OTP extraction + scoring
    microsoft.ts          Token exchange + Graph fetch (server only)
    auth.ts               Admin session signing, timing-safe password check
    human.ts              Turnstile + human-pass cookie
    rate-limit.ts         In-memory rate limiter
    site.ts               Site URL / SEO constants
    i18n.ts               Bangla (default) + English strings
  proxy.ts                Protects /admin only; everything else public
tests/                    Vitest unit tests (fake sample data only)
scripts/screenshots.mjs   Local screenshot helper (playwright-core)
TRAFFIC.md                Honest traffic launch plan
```
