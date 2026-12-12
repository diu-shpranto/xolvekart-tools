// Local screenshot helper. Expects the production server running on
// BASE_URL (default http://127.0.0.1:3210). The tool is public, so no
// login/password is needed. Uses playwright-core with the locally
// cached Chromium (set CHROMIUM_PATH if yours lives elsewhere).
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3210";
const EXECUTABLE =
  process.env.CHROMIUM_PATH ??
  path.join(
    homedir(),
    ".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
  );

mkdirSync(new URL("../screenshots", import.meta.url), { recursive: true });
const out = (name) => new URL(`../screenshots/${name}`, import.meta.url).pathname;

const browser = await chromium.launch({ executablePath: EXECUTABLE });

async function shoot(name, viewport, urlPath) {
  const page = await browser.newPage({ viewport });
  await page.goto(`${BASE}${urlPath}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: out(name), fullPage: true });
  await page.close();
  console.log("saved", name);
}

const mobile = { width: 390, height: 844 };
const desktop = { width: 1280, height: 900 };

await shoot("homepage-mobile.png", mobile, "/");
await shoot("homepage-desktop.png", desktop, "/");
await shoot("docs-mobile.png", mobile, "/docs");

await browser.close();
