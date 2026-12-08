import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);

// 初始
const init = await p.evaluate(() => {
  const i = document.querySelector('.intro-note');
  const r = i.getBoundingClientRect();
  const stage = document.querySelector('.stage');
  return {
    introTop: Math.round(r.top), introBottom: Math.round(r.bottom),
    stageH: stage.clientHeight, stageScrollTop: stage.scrollTop,
    poem1Top: Math.round(document.querySelector('.poem').getBoundingClientRect().top),
    bodyScrollable: document.documentElement.scrollHeight > window.innerHeight,
  };
});
console.log('初始:', JSON.stringify(init));

// 滑动半屏（模拟用户下滑手势，stage 内部 scroll 或 body scroll）
await p.evaluate(() => window.scrollBy(0, 620));
await p.waitForTimeout(600);
const after = await p.evaluate(() => {
  const i = document.querySelector('.intro-note');
  const r = i.getBoundingClientRect();
  return {
    scrollY: Math.round(scrollY),
    introTop: Math.round(r.top),
    introInView: r.bottom > 0 && r.top < innerHeight,
    stageScrollTop: document.querySelector('.stage').scrollTop,
  };
});
console.log('滚620px:', JSON.stringify(after));
await p.screenshot({ path: 'shots4/r5-scrolled.png' });

// 滚回顶
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(400);
const back = await p.evaluate(() => Math.round(document.querySelector('.intro-note').getBoundingClientRect().top));
console.log('滚回顶 introTop:', back);
await b.close();