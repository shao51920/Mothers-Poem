import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = 'file:///D:/UserFiles/deepseek-harness/default-workspace/poem-site/index2.html';
const DIR = 'D:/UserFiles/deepseek-harness/default-workspace/poem-site/video';

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: DIR, size: { width: 1280, height: 720 } }
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(4200);
await page.evaluate(() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' }));
await page.waitForTimeout(4600);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await page.waitForTimeout(2600);
const video = page.video();
await ctx.close();
const path = await video.path();
console.log('VIDEO: ' + path);
await browser.close();