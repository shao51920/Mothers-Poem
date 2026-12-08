import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));

// 1. 导航链接正确性（不再 p/p/）
await p.goto(`${BASE}/p/p-e2ce1622d97d5669cb3c0a00.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const nav = await p.evaluate(() => [...document.querySelectorAll('.nav-left a')].map(a => a.getAttribute('href')));
console.log('导航 href:', JSON.stringify(nav));
// 逐个验证可访问
for (const h of nav) {
  if (!h || h.startsWith('javascript')) continue;
  const res = await p.goto(`${BASE}/p/${h}`, { waitUntil: 'domcontentloaded' }).catch(e => null);
  const st = await p.evaluate(() => document.title || 'NONE').catch(() => 'ERR');
  console.log(`  ${h} → ${st}`);
}

// 2. 落款不贴左边（检查 siggroup 与诗块的相对位置）
await p.goto(`${BASE}/p/p-e2ce1622d97d5669cb3c0a00.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
const layout = await p.evaluate(() => {
  const v = document.querySelector('.verse');
  const sig = document.querySelector('.siggroup');
  const vr = v?.getBoundingClientRect();
  const sr = sig?.getBoundingClientRect();
  return {
    verse: vr ? { x: Math.round(vr.left), y: Math.round(vr.top), w: Math.round(vr.width) } : null,
    sig: sr ? { x: Math.round(sr.left), y: Math.round(sr.top) } : null,
    sigGapFromLeft: sr ? Math.round(sr.left) : null,
    className: document.querySelector('.poem')?.className,
  };
});
console.log('布局:', JSON.stringify(layout));
await p.screenshot({ path: 'shots4/r9-top-page.png' });

// 3. 抽查两首不同 blank 档
for (const [slug, name] of [['p-e2ce16227bc15c698af80000','小寒天(blank-right)'], ['p-e2ce1622baabec69f4860000','乡间春深(blank-mid)']]) {
  await p.goto(`${BASE}/p/${slug}.html`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2200);
  const info = await p.evaluate(() => {
    const v = document.querySelector('.verse');
    const sig = document.querySelector('.siggroup');
    return {
      cls: document.querySelector('.poem')?.className,
      verseX: v ? Math.round(v.getBoundingClientRect().left) : null,
      verseW: v ? Math.round(v.getBoundingClientRect().width) : null,
      sigX: sig ? Math.round(sig.getBoundingClientRect().left) : null,
    };
  });
  console.log(`${name}:`, JSON.stringify(info));
  await p.screenshot({ path: `shots4/r9-${slug.slice(-6)}.png` });
}

// 4. 目录箭头位置
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1800);
const arrow = await p.evaluate(() => {
  const a = document.querySelector('.mulu-arrow');
  const r = a?.getBoundingClientRect();
  return { right: r ? Math.round(r.right) : null, viewW: window.innerWidth, overflow: r ? r.right > window.innerWidth : null };
});
console.log('目录箭头:', JSON.stringify(arrow));

console.log('errors:', errs.length ? errs : '无');
await b.close();