import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);
const chk = await p.evaluate(() => ({
  topbarMulu: !!document.querySelector('.topbar .mulu-link'),
  homeMulu: !!document.querySelector('.home-mulu'),
  homeIntro: !!document.querySelector('.home-intro'),
  homeActions: !!document.querySelector('.home-actions'),
  badge: document.querySelector('.today-badge')?.textContent.trim(),
  poems: document.querySelectorAll('.poem').length,
}));
console.log(JSON.stringify(chk));
// 让操作栏显示出来再截图
await p.mouse.move(200, 400);
await p.mouse.move(210, 410);
await p.waitForTimeout(500);
await p.screenshot({ path: 'shots4/home-final.png' });
await b.close();