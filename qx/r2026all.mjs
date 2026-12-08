import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

// 2026 全部 18 首
const all = JSON.parse((await (await fetch(`${BASE}/assets/search-index.json`)).text()));
const y26 = all.filter(x => !x.featured && x.year === 2026);
console.log('2026 非精选:', y26.length);

// 抽查 6 张不同布局方向
const picks = [
  'p-e2ce162229b59569430f0800',  // 雨水 左上亮
  'p-e2ce1622dd39376a0afd0500',  // 今日夏至 左右上亮
  'p-e2ce16229ce8336a57450500',  // 端午 左上亮+左中重
  'p-e2ce162273dd8e6a6d130d00',  // 秋日安康 右上亮
  'p-e2ce1622baabec69f4860000',  // 乡间春深 中上/右上
  'p-e2ce1622e55af969eb040c00',  // 丙午立夏
];
for (const slug of picks) {
  await p.goto(`${BASE}/p/${slug}.html`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2400);
  const info = await p.evaluate(() => {
    const verse = document.querySelector('.verse');
    const r = verse?.getBoundingClientRect();
    return { title: document.querySelector('.title')?.textContent, verseY: r ? Math.round(r.top) : null, verseH: r ? Math.round(r.height) : null, cols: document.querySelectorAll('.col').length };
  });
  console.log(`${slug.slice(-6)} ${info.title.padEnd(10)} 诗句Y=${info.verseY} H=${info.verseH} 列=${info.cols}`);
  await p.screenshot({ path: `shots4/2026b-${slug.slice(-6)}.png` });
}
await b.close();