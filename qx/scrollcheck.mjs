import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);

const info = await p.evaluate(() => {
  const rows = [...document.querySelectorAll('.mulu-row')];
  return rows.map(r => {
    const track = r.querySelector('.mulu-track');
    const year = r.querySelector('.mulu-year')?.textContent.trim();
    const items = r.querySelectorAll('.mulu-item').length;
    const scrollable = track ? track.scrollWidth > track.clientWidth : false;
    return { year, items, scrollable, trackW: track?.scrollWidth, viewW: track?.clientWidth };
  });
});
console.log('年份行信息:');
info.forEach(i => console.log(`  ${i.year}: ${i.items}首 可横向滚动=${i.scrollable} (内容${i.trackW}px/视口${i.viewW}px)`));

// 截 2018 行的滚动效果
const r2018 = await p.evaluate(() => {
  const row = document.querySelector('#yr-2018');
  if (!row) return null;
  row.scrollIntoView();
  const track = row.querySelector('.mulu-track');
  return track ? { before: track.scrollLeft, max: track.scrollWidth - track.clientWidth } : null;
});
await p.waitForTimeout(600);
await p.screenshot({ path: 'shots4/mulu-2018-a.png' });
if (r2018 && r2018.max > 0) {
  await p.evaluate(() => {
    const track = document.querySelector('#yr-2018 .mulu-track');
    track.scrollLeft = track.scrollWidth;
  });
  await p.waitForTimeout(500);
  console.log('2018 行滚动前:', r2018.before, '/ max', r2018.max);
  await p.screenshot({ path: 'shots4/mulu-2018-b.png' });
}
await b.close();