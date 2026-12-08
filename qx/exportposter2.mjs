import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:4319';
const slug = process.argv[2] || 'p-e2ce16227b27e669ef330b00';
const out = process.argv[3] || 'shots4/poster-long.jpg';

const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/p/${slug}.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
// 检查这首诗的标题字数和列数
const info = await p.evaluate(() => {
  const el = document.querySelector('.poem');
  return { title: el.dataset.title, lines: JSON.parse(el.dataset.lines || '[]'), date: el.dataset.date };
});
console.log('标题:', info.title, `(${[...info.title].length}字)`);
console.log('列数:', info.lines.length);
info.lines.forEach((l, i) => console.log(`  列${i} ${[...l].length}字 ${l}`));

await p.evaluate(() => document.querySelector('[data-action="poster"]').click());
await p.waitForTimeout(3000);
const du = await p.evaluate(() => document.querySelector('.sheet img')?.src || '');
if (du.startsWith('data:image')) {
  fs.writeFileSync(out, Buffer.from(du.split(',')[1], 'base64'));
  console.log('saved', out);
}
await b.close();