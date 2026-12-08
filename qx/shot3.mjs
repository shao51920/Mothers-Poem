import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
import fs from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:4319';
fs.mkdirSync('shots3', { recursive: true });

const b = await chromium.launch({ executablePath: EDGE, headless: true });

// 手机视口
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
const p = await m.newPage();
const errs = [];
p.on('console', m2 => { if (m2.type() === 'error') errs.push(m2.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));

await p.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
await p.waitForTimeout(2600);
await p.screenshot({ path: 'shots3/m1.png' });

// 量竖排几何
const geo = await p.evaluate(() => {
  const s = document.querySelector('.poem');
  const v = s.querySelector('.verse');
  const kids = [...v.children].map(k => {
    const r = k.getBoundingClientRect();
    return { cls: k.className, tag: k.tagName, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), txt: (k.textContent || '').slice(0, 12) };
  });
  const vr = v.getBoundingClientRect();
  return {
    viewport: { w: innerWidth, h: innerHeight },
    verse: { x: Math.round(vr.x), y: Math.round(vr.y), w: Math.round(vr.width), h: Math.round(vr.height) },
    kids,
    scrollW: document.documentElement.scrollWidth,
    overflowX: document.documentElement.scrollWidth > innerWidth,
  };
});
console.log(JSON.stringify(geo, null, 1));

// 滚到第二首
await p.evaluate(() => document.getElementById('yuhou-lantian').scrollIntoView());
await p.waitForTimeout(2800);
await p.screenshot({ path: 'shots3/m2.png' });

// 单首页
await p.goto(BASE + '/hanlu.html', { waitUntil: 'networkidle' });
await p.waitForTimeout(2600);
await p.screenshot({ path: 'shots3/m3-hanlu.png' });

// 海报
await p.click('[data-action="poster"]');
await p.waitForTimeout(2500);
await p.screenshot({ path: 'shots3/m4-poster.png' });
const hasPoster = await p.evaluate(() => {
  const img = document.querySelector('.sheet img');
  return img ? { src: img.src.slice(0, 30), len: img.src.length } : null;
});
console.log('poster:', JSON.stringify(hasPoster));
await p.keyboard.press('Escape').catch(() => {});
await p.click('.sheet .back').catch(() => {});

// 桌面
const d = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const dp = await d.newPage();
await dp.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
await dp.waitForTimeout(2600);
await dp.screenshot({ path: 'shots3/d1.png' });

console.log('console errors:', errs.length ? errs : 'none');
await b.close();
