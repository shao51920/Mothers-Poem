import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = 'file:///D:/UserFiles/deepseek-harness/default-workspace/poem-site/index2.html';
const OUT = 'D:/UserFiles/deepseek-harness/default-workspace/poem-site/shots2/';

const browser = await chromium.launch({ executablePath: EDGE, headless: true });

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(3600);
await page.screenshot({ path: OUT + '01-p1.png' });

await page.evaluate(() => window.scrollTo(0, window.innerHeight));
await page.waitForTimeout(3600);
await page.screenshot({ path: OUT + '02-p2.png' });

await page.click('#btnN');
await page.waitForTimeout(1200);
await page.screenshot({ path: OUT + '03-p2-night.png' });

const mctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true
});
const m = await mctx.newPage();
await m.goto(URL, { waitUntil: 'load' });
await m.waitForTimeout(3600);
await m.screenshot({ path: OUT + '04-mobile-p1.png' });

await browser.close();
console.log('done');