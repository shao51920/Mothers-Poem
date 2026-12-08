import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

// 搜索层打开状态截图
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
await p.click('[data-search]');
await p.waitForTimeout(600);
await p.fill('.search-head input', '重阳');
await p.waitForTimeout(800);
await p.screenshot({ path: 'shots4/search-open.png' });

// 目录页整体（含搜索按钮位置）
await p.click('.search-close');
await p.waitForTimeout(400);
await p.screenshot({ path: 'shots4/mulu-with-search.png', fullPage: false });

// p/ 单页目录按钮位置
await p.goto(`${BASE}/p/p-e2ce16221e123b529b7c0000.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
await p.screenshot({ path: 'shots4/plain-withmulu.png' });

console.log('截图完成');
await b.close();