import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);

// 初始
const init = await p.evaluate(() => {
  const i = document.querySelector('.intro-note');
  const r = i.getBoundingClientRect();
  return { top: Math.round(r.top), inView: r.bottom > 0 && r.top < innerHeight };
});
console.log('初始:', JSON.stringify(init));

// 滚 300px（超过介绍词高度）
await p.evaluate(() => window.scrollBy(0, 300));
await p.waitForTimeout(500);
const after = await p.evaluate(() => {
  const i = document.querySelector('.intro-note');
  const r = i.getBoundingClientRect();
  const stage = document.querySelector('.stage');
  return {
    introTop: Math.round(r.top),
    introInView: r.bottom > 0 && r.top < innerHeight,
    bodyScrollY: Math.round(scrollY),
    stageTop: Math.round(stage.getBoundingClientRect().top),
  };
});
console.log('滚300px后:', JSON.stringify(after));

// 滚回顶部
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(400);
const back = await p.evaluate(() => {
  const r = document.querySelector('.intro-note').getBoundingClientRect();
  return { introTop: Math.round(r.top), inView: r.bottom > 0 };
});
console.log('滚回顶部:', JSON.stringify(back));
await b.close();