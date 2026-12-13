import { chromium } from "playwright-core";
import { homedir } from "node:os";
import path from "node:path";
const EXECUTABLE = path.join(homedir(), ".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");
const BASE = "http://127.0.0.1:3210";
const browser = await chromium.launch({ executablePath: EXECUTABLE });

// Real live payload, fetched server-side (VM browser cannot tunnel the egress proxy)
const liveRates = await (await fetch("https://open.er-api.com/v6/latest/USD")).text();
console.log("live payload BDT:", JSON.parse(liveRates).rates.BDT);

async function shoot(name, viewport, urlPath, opts = {}) {
  const page = await browser.newPage({ viewport });
  if (opts.rates) {
    await page.route("https://open.er-api.com/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: liveRates }));
  }
  await page.goto(`${BASE}${urlPath}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(opts.wait ?? 900);
  if (opts.action) await opts.action(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: `screenshots/${name}`, fullPage: opts.fullPage ?? false });
  console.log(name, "overflow:", overflow);
  await page.close();
}

const mobile = { width: 390, height: 844 };
await shoot("phaseb-password-mobile.png", mobile, "/password-generator", { fullPage: true });
await shoot("phaseb-qr-mobile.png", mobile, "/qr-generator", { fullPage: true });
await shoot("phaseb-currency-mobile.png", mobile, "/currency-converter", { fullPage: true, rates: true, wait: 1500 });
await shoot("phaseb-homepage-mobile.png", mobile, "/", { fullPage: true });
await shoot("phaseb-homepage-desktop.png", { width: 1440, height: 900 }, "/", { fullPage: true });
await shoot("phaseb-homepage-more-desktop.png", { width: 1440, height: 900 }, "/", {
  action: async (page) => {
    await page.getByRole("button", { name: /আরো|More/ }).first().click();
    await page.waitForTimeout(600);
  },
});
const laptop = { width: 1366, height: 768 };
await shoot("desktop1366-homepage.png", laptop, "/");
await shoot("desktop1366-gmail-checker.png", laptop, "/gmail-checker");
await shoot("desktop1366-password-generator.png", laptop, "/password-generator");
await browser.close();
