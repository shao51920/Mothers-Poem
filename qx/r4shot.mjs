import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

// 目录页标题
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
await p.screenshot({ path: 'shots4/r4-mulu-head.png' });

// 首页第一屏
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
await p.screenshot({ path: 'shots4/r4-home.png' });

// 首页诗页（滚动后箭头）
await p.evaluate(() => window.scrollBy(0, 400));
await p.waitForTimeout(900);
await p.screenshot({ path: 'shots4/r4-poem-arrow.png' });

// 底栏截图（按钮靠右）
await p.screenshot({ path: 'shots4/r4-bottombar.png' });
await b.close();
console.log('done');