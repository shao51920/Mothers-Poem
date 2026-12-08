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

// 1. 首页：标题、介绍词、滚动顶走测试
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
const h1 = await p.evaluate(() => ({
  head: document.querySelector('.intro-head')?.textContent,
  body: document.querySelector('.intro-body')?.textContent?.slice(0, 40),
  introRect: (() => { const r = document.querySelector('.intro-note')?.getBoundingClientRect(); return r ? { top: Math.round(r.top), h: Math.round(r.height) } : null; })(),
}));
console.log('首页顶部:', JSON.stringify(h1));
await p.screenshot({ path: 'shots4/r3-home-top.png' });

// 滚动 0.5 屏，看介绍词是否被顶走
await p.evaluate(() => window.scrollBy(0, window.innerHeight * 0.55));
await p.waitForTimeout(700);
const after = await p.evaluate(() => {
  const r = document.querySelector('.intro-note')?.getBoundingClientRect();
  return r ? { top: Math.round(r.top), visible: r.bottom > 0 && r.top < window.innerHeight } : null;
});
console.log('滚动半屏后 intro:', JSON.stringify(after));
await p.screenshot({ path: 'shots4/r3-scrolled.png' });

// 2. 目录页：标题、搜索图标无框
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1800);
const mulu = await p.evaluate(() => {
  const main = document.querySelector('.mulu-title-main')?.textContent;
  const count = document.querySelector('.mulu-count')?.textContent.trim();
  const searchSvg = !!document.querySelector('.search-btn-inbar svg');
  const btnStyle = document.querySelector('.search-btn-inbar') ? getComputedStyle(document.querySelector('.search-btn-inbar')) : null;
  return { main, count, searchSvg, btnBorder: btnStyle?.border, btnBg: btnStyle?.background };
});
console.log('目录页:', JSON.stringify(mulu));
await p.screenshot({ path: 'shots4/r3-mulu-head.png' });

// 3. 底栏按钮靠右
const bar = await p.evaluate(() => {
  const bar = document.querySelector('.bottombar');
  return bar ? getComputedStyle(bar).justifyContent : null;
});
console.log('底栏对齐:', bar);

console.log('console errors:', errs.length ? errs : '无');
await b.close();