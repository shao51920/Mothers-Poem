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

// 目录页整体
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1800);
const rows = await p.evaluate(() => [...document.querySelectorAll('.mulu-row')].map(r => r.querySelector('.mulu-year')?.textContent.trim()));
console.log('年份行:', rows.join(' '));

// 自动播放检查（刚打开时 muted，点击后 unmute 到 30%）
const volBefore = await p.evaluate(() => {
  const a = document.querySelector('audio');
  return a ? { muted: a.muted, vol: a.volume } : null;
});
await p.mouse.click(195, 400);
await p.waitForTimeout(2500);
const volAfter = await p.evaluate(() => {
  const btn = document.querySelector('[data-action="music"]');
  return { btnOn: btn?.classList.contains('on') };
});
console.log('打开时(静音预载):', JSON.stringify(volBefore));
console.log('点击后按钮亮:', volAfter.btnOn);

// 无分享/存图按钮
const btns = await p.evaluate(() => [...document.querySelectorAll('.bottombar .btn')].map(x => x.textContent.trim()));
console.log('目录底部按钮:', JSON.stringify(btns));

// 点击一个无题条目进单页
await p.evaluate(() => {
  const item = [...document.querySelectorAll('.mulu-item')].find(a => a.textContent.includes('无题之一'));
  if (item) item.scrollIntoView();
});
await p.waitForTimeout(400);
const clicked = await p.evaluate(() => {
  const item = [...document.querySelectorAll('.mulu-item')].find(a => a.textContent.includes('无题之一'));
  if (item) item.click();
  return !!item;
});
await p.waitForTimeout(1500);
console.log('点击无题之一:', clicked, '→ URL:', p.url().replace(BASE, ''));
const single = await p.evaluate(() => ({
  title: document.querySelector('.title')?.textContent,
  cols: [...document.querySelectorAll('.col')].map(c => c.textContent),
  cls: document.querySelector('.poem')?.className,
}));
console.log('单页:', JSON.stringify(single));

console.log('console errors:', errs.length ? errs : '无');
await b.close();