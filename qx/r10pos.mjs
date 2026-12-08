import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

const cases = [
  ['p-e2ce1622d97d5669cb3c0a00', '庆祝元旦'],
  ['p-e2ce16227bc15c698af80000', '小寒天'],
  ['p-e2ce16226253a66974790d00', '丙午第一轮明月(drop-mid)'],
  ['p-e2ce16227b27e669ef330b00', '今日谷雨(drop-mid)'],
];
for (const [slug, name] of cases) {
  await p.goto(`${BASE}/p/${slug}.html`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2400);
  const m = await p.evaluate(() => {
    const v = document.querySelector('.verse');
    const r = v.getBoundingClientRect();
    const vh = window.innerHeight;
    return {
      top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height),
      vh, topRatio: +(r.top / vh * 100).toFixed(1), bottomRatio: +(r.bottom / vh * 100).toFixed(1),
      cls: document.querySelector('.poem').className,
    };
  });
  console.log(`${name.padEnd(24)} 诗块 top=${m.top} (${m.topRatio}%) bottom=${m.bottom} (${m.bottomRatio}%) h=${m.h}`);
  await p.screenshot({ path: `shots4/r10-${slug.slice(-6)}.png` });
}
await b.close();