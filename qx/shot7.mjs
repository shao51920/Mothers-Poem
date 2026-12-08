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

// 1. 闲时爱书诗格式化
await p.goto(`${BASE}/xianshi-aishushi.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2600);
const xian = await p.evaluate(() => {
  const sec = document.querySelector('.poem');
  const cols = [...document.querySelectorAll('.col')].map(c => c.textContent);
  const hasColWrap = !!document.querySelector('.col-wrap');
  const cls = sec.className;
  return { cls, cols, hasColWrap, sig: document.querySelector('.sig')?.textContent };
});
console.log('闲时爱书诗:', JSON.stringify(xian, null, 1));
await p.screenshot({ path: 'shots4/xianshi-fixed.png' });

// 2. mulu 目录（首屏 + 滚动）
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
const muluInfo = await p.evaluate(() => {
  const heading = document.querySelector('.mulu-heading')?.textContent;
  const items = document.querySelectorAll('.mulu-item').length;
  const years = [...document.querySelectorAll('.mulu-year')].map(y => y.textContent);
  const firstFew = [...document.querySelectorAll('.mulu-item')].slice(0, 5).map(a => a.textContent.trim().replace(/\s+/g, ' '));
  return { heading, items, years: years.slice(0, 6), firstFew };
});
console.log('mulu:', JSON.stringify(muluInfo, null, 1));
await p.screenshot({ path: 'shots4/mulu-top.png' });
// 滚动到底部看较新的
await p.evaluate(() => {
  const list = document.querySelector('.mulu-list');
  if (list) list.scrollTop = list.scrollHeight;
});
await p.waitForTimeout(800);
await p.screenshot({ path: 'shots4/mulu-bottom.png' });

// 3. 一首全量诗单页（如 2013 年最早的）
await p.goto(`${BASE}/p/p-e2ce16222acc3952e3d70900.html`, { waitUntil: 'networkidle' }).catch(async () => {
  // 如果文件名不是这个格式，找第一个 p/ 页
  const idx = await (await fetch(`${BASE}/mulu.html`)).text();
  console.log('single page name guess failed');
});
// 试一个 p/ 页
await p.goto(`${BASE}/p/p-e2ce16222acc3952e3d70900.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const plainInfo = await p.evaluate(() => {
  const sec = document.querySelector('.poem');
  const cols = [...document.querySelectorAll('.col')].map(c => c.textContent);
  return { cls: sec?.className, cols, title: document.querySelector('.title')?.textContent };
});
console.log('全量单页:', JSON.stringify(plainInfo));
await p.screenshot({ path: 'shots4/plain-page.png' });

console.log('console errors:', errs.length ? errs : 'none');
await b.close();