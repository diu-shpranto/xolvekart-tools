import { chromium } from "playwright-core";
import { homedir } from "node:os";
import path from "node:path";
const EXECUTABLE = path.join(homedir(), ".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");
const browser = await chromium.launch({ executablePath: EXECUTABLE });
for (const vp of [{width:1366,height:768},{width:1440,height:900}]) {
  for (const p of ["/","/gmail-checker","/temp-mail","/password-generator","/email-extractor"]) {
    const page = await browser.newPage({ viewport: vp });
    await page.goto(`http://127.0.0.1:3210${p}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    const m = await page.evaluate(() => {
      const btn = document.querySelector(".xm-btn-primary");
      const r = btn?.getBoundingClientRect();
      return {
        btnBottom: r ? Math.round(r.bottom) : null,
        btnText: btn?.textContent?.trim().slice(0, 30),
        docH: document.documentElement.scrollHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    console.log(`${vp.width}x${vp.height}`, p, JSON.stringify(m), "buttonVisible:", m.btnBottom !== null && m.btnBottom <= vp.height);
    await page.close();
  }
}
await browser.close();
