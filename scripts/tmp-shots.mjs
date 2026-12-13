import { chromium } from "playwright-core";
import { homedir } from "node:os";
import path from "node:path";
const BASE = "http://127.0.0.1:3210";
const EXECUTABLE = path.join(homedir(), ".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");
const out = (n) => `/home/hatch/workspace/xolvemail/screenshots/${n}`;
const browser = await chromium.launch({ executablePath: EXECUTABLE });
async function shoot(name, viewport, urlPath) {
  const page = await browser.newPage({ viewport });
  const res = await page.goto(`${BASE}${urlPath}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const nav = await page.evaluate(() => {
    const bars = [...document.querySelectorAll('nav[aria-label="Tools"]')];
    return bars.map((b) => ({ visible: b.offsetParent !== null || getComputedStyle(b).position === "fixed", text: b.innerText.replace(/\n/g, " | ") }));
  });
  await page.screenshot({ path: out(name) });
  console.log(name, "status", res.status(), "overflow", overflow, JSON.stringify(nav));
  await page.close();
}
await shoot("nav-mobile-home.png", { width: 390, height: 844 }, "/");
await shoot("nav-mobile-gmail.png", { width: 390, height: 844 }, "/gmail-checker");
await shoot("nav-desktop-home.png", { width: 1440, height: 900 }, "/");
await shoot("nav-desktop-gmail.png", { width: 1440, height: 900 }, "/gmail-checker");
const page = await browser.newPage();
for (const p of ["/2fa", "/sitemap.xml"]) {
  const r = await page.goto(`${BASE}${p}`);
  console.log(p, r.status(), p === "/sitemap.xml" ? (await page.content()).includes("/2fa") : "");
}
await browser.close();
