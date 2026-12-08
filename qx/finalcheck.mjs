import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
const p = await ctx.newPage();
const bad = [];
p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace(BASE, '')); });

// 1. mulu 页
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const mulu = await p.evaluate(() => ({
  heading: document.querySelector('.mulu-heading')?.textContent,
  items: document.querySelectorAll('.mulu-item').length,
  years: [...document.querySelectorAll('.mulu-year')].map(y => y.textContent),
}));
console.log('mulu:', JSON.stringify(mulu));
await p.screenshot({ path: 'shots4/mulu-final-top.png' });

// 点第一个链接（2013 中秋节快乐）
await p.click('.mulu-item');
await p.waitForTimeout(1800);
console.log('点目录进入:', p.url().replace(BASE, ''));
const plainPage = await p.evaluate(() => ({
  title: document.querySelector('.title')?.textContent,
  cols: [...document.querySelectorAll('.col')].map(c => c.textContent),
  cls: document.querySelector('.poem')?.className,
  cssLoaded: !!getComputedStyle(document.querySelector('.verse')).fontFamily,
}));
console.log('全量单页:', JSON.stringify(plainPage));
await p.screenshot({ path: 'shots4/plain-final.png' });

// 2. 闲时爱书诗
await p.goto(`${BASE}/xianshi-aishushi.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
const xian = await p.evaluate(() => ({
  cls: document.querySelector('.poem')?.className,
  cols: [...document.querySelectorAll('.col')].map(c => c.textContent),
  hasColWrap: !!document.querySelector('.col-wrap'),
}));
console.log('闲时爱书诗:', JSON.stringify(xian));
await p.screenshot({ path: 'shots4/xianshi-final.png' });

// 3. 首页
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
const idx = await p.evaluate(() => ({
  title: document.title,
  sections: document.querySelectorAll('.poem').length,
}));
console.log('首页:', JSON.stringify(idx));

// 清掉 404 里 img 资源（plain 无图）后看真实错误
const realBad = bad.filter(x => !x.includes('/img/'));
console.log('http>=400 (排除缺图):', realBad.length ? realBad : '无');
await b.close();