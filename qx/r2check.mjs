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

// 1. 首页：介绍词 + 箭头 + 无序号
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);
const idx = await p.evaluate(() => {
  const intro = document.querySelector('.intro-note');
  const introPos = intro ? getComputedStyle(intro).position : null;
  const head = document.querySelector('.intro-head')?.textContent;
  const body = document.querySelector('.intro-body')?.textContent;
  const hints = document.querySelectorAll('.scroll-hint').length;
  const counter = document.querySelector('.counter');
  const title = document.querySelector('.topbar .brand')?.textContent;
  return { introPos, head, body: body?.slice(0, 60), hints, counter: !!counter, title };
});
console.log('首页:', JSON.stringify(idx, null, 1));
await p.screenshot({ path: 'shots4/r2-home-top.png' });

// 滚动到第二首看箭头
await p.evaluate(() => window.scrollTo(0, window.innerHeight * 1.05));
await p.waitForTimeout(900);
await p.screenshot({ path: 'shots4/r2-scroll-hint.png' });

// 2. 目录页
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1800);
const mulu = await p.evaluate(() => {
  const heading = document.querySelector('.mulu-heading')?.textContent.trim().replace(/\s+/g, ' ');
  const headingPos = document.querySelector('.mulu-heading')?.getBoundingClientRect();
  const topRight = document.querySelector('.top-right')?.textContent.replace(/\s+/g, '').trim();
  const searchInBar = !!document.querySelector('.search-btn-inbar');
  const standalone = !!document.querySelector('.search-btn');
  return { heading, headingTop: headingPos?.top, topRight, searchInBar, standalone };
});
console.log('目录页:', JSON.stringify(mulu, null, 1));
await p.screenshot({ path: 'shots4/r2-mulu-top.png' });

// 3. p/ 单页底栏
await p.goto(`${BASE}/p/p-e2ce16221e123b529b7c0000.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
const pbar = await p.evaluate(() => {
  const bar = document.querySelector('.bottombar');
  return bar ? bar.textContent.replace(/\s+/g, ' ').trim() : '无';
});
console.log('p/ 页底栏:', JSON.stringify(pbar));
await p.screenshot({ path: 'shots4/r2-plain-bottom.png' });

console.log('console errors:', errs.length ? errs : '无');
await b.close();