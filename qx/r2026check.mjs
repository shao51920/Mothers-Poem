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

// 几个有代表性的 2026 页：庆祝元旦、小寒天、丙午第一轮明月、今日谷雨、重阳享秋光
const cases = [
  ['p/p-e2ce1622d97d5669cb3c0a00.html', '庆祝元旦'],
  ['p/p-e2ce16227bc15c698af80000.html', '小寒天'],
  ['p/p-e2ce16226253a66974790d00.html', '丙午第一轮明月'],
  ['p/p-e2ce16227b27e669ef330b00.html', '今日谷雨'],
];
for (const [path, name] of cases) {
  await p.goto(`${BASE}/${path}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2600);
  const info = await p.evaluate(() => {
    const sec = document.querySelector('.poem');
    const verse = sec?.querySelector('.verse');
    const vr = verse?.getBoundingClientRect();
    const img = document.querySelector('.bg img');
    const bgOk = img ? (img.complete && img.naturalWidth > 0) : false;
    return {
      cls: sec?.className,
      verseTop: vr ? Math.round(vr.top) : null,
      verseH: vr ? Math.round(vr.height) : null,
      title: document.querySelector('.title')?.textContent,
      cols: document.querySelectorAll('.col').length,
      bgOk,
    };
  });
  console.log(`${name}:`, JSON.stringify(info));
  await p.screenshot({ path: `shots4/2026-${name}.png` });
}
console.log('errors:', errs.length ? errs : '无');
await b.close();