import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = 'file:///D:/UserFiles/deepseek-harness/default-workspace/poem-site/index.html';
const OUT = 'D:/UserFiles/deepseek-harness/default-workspace/poem-site/shots/';

const browser = await chromium.launch({ executablePath: EDGE, headless: true });

// ---------- desktop ----------
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(1400);
await page.screenshot({ path: OUT + '01-desktop-p1.png' });

await page.evaluate(() => window.scrollTo(0, window.innerHeight));
await page.waitForTimeout(1400);
await page.screenshot({ path: OUT + '02-desktop-p2.png' });

// vertical mode
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.click('#btnV');
await page.waitForTimeout(1000);
await page.screenshot({ path: OUT + '03-vertical-p1.png' });

// vertical + night
await page.click('#btnN');
await page.waitForTimeout(1000);
await page.screenshot({ path: OUT + '04-vertical-night-p1.png' });

// mobile (fresh context so toggles reset)
const mctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true
});
const m = await mctx.newPage();
await m.goto(URL, { waitUntil: 'load' });
await m.waitForTimeout(1400);
await m.screenshot({ path: OUT + '05-mobile-p1.png' });
await m.evaluate(() => window.scrollTo(0, window.innerHeight * 0.6));
await m.waitForTimeout(1200);
await m.screenshot({ path: OUT + '06-mobile-p1-text.png' });

await browser.close();
console.log('done');