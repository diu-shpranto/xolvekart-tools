# CodeByXolve — Traffic Launch Plan

Goal: real, returning users for a free public tool. No spam, no fake
stats, no bought traffic. The tool itself is the product — every step
below sends people to a page that actually works without login.

## Positioning (one line, use everywhere)

> Hotmail/Outlook verification code in seconds — free, no login,
> password never asked, nothing stored. / হটমেইল-আউটলুকের কোড কয়েক
> সেকেন্ডে — ফ্রি, login ছাড়া, password লাগে না।

The safety angle (password dropped in browser, nothing stored) is the
honest difference from existing tools — lead with it.

## SEO keywords

English (homepage + /docs already target these):
- get hotmail verification code
- outlook verification code fetch
- hotmail otp code checker
- outlook otp extractor graph api
- hotmail code bulk fetch
- microsoft graph mail otp api

Bangla:
- হটমেইল ভেরিফিকেশন কোড
- আউটলুক ওটিপি কোড
- হটমেইল কোড বের করা
- ইমেইল ভেরিফিকেশন কোড টুল

Long-tail content ideas (one small page/post each, only when real):
- "Facebook code Hotmail-এ আসছে না? Junk folder check করুন" (the tool
  already checks Junk — show it)
- "Refresh token expired হলে কী করবেন"
- "email|password|token|client_id format মানে কী" (explain password drop)

## Launch checklist (in order)

1. **Domain + env:** pick the domain/subdomain, set
   `NEXT_PUBLIC_SITE_URL`, deploy, confirm homepage works without login,
   `/sitemap.xml` and `/robots.txt` load with the real domain.
2. **Google Search Console:** add the domain property, verify (DNS TXT),
   submit `https://YOUR-DOMAIN/sitemap.xml`, request indexing for `/`
   and `/docs`. Repeat in Bing Webmaster Tools (import from GSC).
3. **Analytics:** set `NEXT_PUBLIC_GA_ID` or Plausible before promoting,
   so you can see which channel actually brings users.
4. **Turnstile decision:** launch without captcha for zero friction;
   enable both Turnstile env keys the moment abuse/bot traffic appears.
5. **Tutorial video (34–60s, real screen recording):** paste a demo line
   (your own account, code blurred if needed) → tap কোড নিন → copy code →
   paste into Facebook/WhatsApp verify screen. Post on your Facebook
   Page, YouTube Shorts, TikTok. Pin the link in comments. Reuse the
   same clip everywhere; remake only when UI changes.
6. **Facebook promotion (honest, no spam):**
   - Post on your own Page/profile with the tutorial video + link.
   - Share in relevant BD tech/seller/account-help groups **only where
     self-promotion is allowed**; write a helpful post ("password না
     দিয়ে Hotmail code আনার উপায়") instead of a bare link drop.
   - Answer existing "hotmail code আসছে না" questions with the tool as
     one option, where group rules allow.
7. **WhatsApp/Telegram:** share in your own customer/community groups
   with one line on why it is safer (password never sent). The site's
   share buttons make resharing one tap for users.
8. **Developer traffic:** `/docs` page is the hook — mention the free
   API in dev communities you already belong to, with the placeholder
   curl example. Bots/scripts users return daily.
9. **Backlinks (earned, not bought):**
   - Link from your other sites/profiles (OrderlinkBD footer or tools
     page, portfolio, XolveKart page) — real sites you own.
   - Submit to free-tool directories that accept submissions honestly
     (check each site's rules; skip paid link schemes).
   - If you write a blog post/tutorial anywhere, link the tool as the
     working demo.

## Retention (traffic that comes back)

- Speed + zero login is the retention feature. Keep it that way.
- Related-tools section already promises Temp Mail, 2FA Generator,
  FB UID Check as "coming soon" — ship them in that order; each new
  tool links back to CodeByXolve and vice versa (suite effect, like the
  reference site's 14-tool drawer).
- Wait-for-code + bulk + Junk check are the features power users
  bookmark for. Mention them in every post.
- Keep BN default — most target users search in Bangla/Banglish.

## Tools-suite expansion order

1. **Temp Mail** — highest search demand, brings new users who then
   discover the code tool. (Needs a mail server/domain setup — biggest
   build; plan separately.)
2. **2FA Generator** — tiny build, fully client-side TOTP, zero server
   cost, very shareable.
3. **FB UID Check** — bulk checker audience overlaps with code-tool
   users; export features drive repeat visits.

Each tool: same design system, same footer cross-links, own SEO title,
honest "coming soon" until it actually works.

## What NOT to do

- No fake user counts, testimonials, or "10,000+ users" claims.
- No spam posting, mass DM, or group link-dropping against group rules.
- No buying traffic/backlinks — it risks the domain and teaches nothing.
- No collecting passwords "for convenience" — the safety story is the
  brand; breaking it kills trust and the SEO angle with it.

## Measure weekly (5 minutes)

- Search Console: impressions/clicks for the keyword list above.
- Analytics: visitors, top referrer (Facebook vs Google vs direct),
  return-visitor share.
- Server: rate-limit hits (abuse signal → enable Turnstile).
- Decide one improvement per week from real data, not guesses.
