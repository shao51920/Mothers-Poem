import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERR ' + e.message));

// 1. 目录页搜索
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const hasSearchBtn = await p.evaluate(() => !!document.querySelector('[data-search]'));
console.log('搜索按钮:', hasSearchBtn);
if (hasSearchBtn) {
  await p.click('[data-search]');
  await p.waitForTimeout(800);
  const layerOpen = await p.evaluate(() => document.querySelector('.search-layer')?.classList.contains('open'));
  console.log('搜索层打开:', layerOpen);
  // 输入"寒"搜索
  await p.fill('.search-head input', '寒露');
  await p.waitForTimeout(600);
  const results = await p.evaluate(() =>
    [...document.querySelectorAll('.search-item .si-title')].map(x => x.textContent).slice(0, 6)
  );
  console.log('搜"寒露"结果:', JSON.stringify(results));
  // 点第一条
  await p.click('.search-item');
  await p.waitForTimeout(1500);
  console.log('点击后 URL:', p.url().replace(BASE, ''));
  const t = await p.evaluate(() => document.querySelector('.title')?.textContent);
  console.log('到达页面标题:', t);
}

// 2. p/ 单页目录按钮
await p.goto(`${BASE}/p/p-e2ce16221e123b529b7c0000.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
const muluLink = await p.evaluate(() => {
  const a = document.querySelector('.bottombar a[href="../mulu.html"]');
  return a ? a.textContent.trim() : null;
});
console.log('p/ 页目录按钮:', muluLink);

// 3. SW 注册
await p.evaluate(async () => {
  if ('serviceWorker' in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations();
    window.__swCount = regs.length;
  } else window.__swCount = 'not supported';
});
await p.waitForTimeout(800);
const swCount = await p.evaluate(() => window.__swCount);
console.log('SW 注册数:', swCount);

console.log('console errors:', errs.length ? errs : '无');
await b.close();