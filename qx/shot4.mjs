import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
import fs from 'node:fs';
import { createRequire as cr2 } from 'node:module';
const r2 = cr2(import.meta.url);
const sharp = r2('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

const picks = [
  ['lijiang-changwan', 'v-right'],
  ['yuhou-lantian', 'v-mid'],
  ['mumianhua', 'v-left+tag'],
  ['hanlu', 'v-right'],
];
fs.mkdirSync('shots4', { recursive: true });

for (const [slug, label] of picks) {
  await p.goto(`${BASE}/${slug}.html`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2800);
  await p.screenshot({ path: `shots4/${slug}.png` });
  console.log('shot', slug, label);
}
await b.close();

// 拼版
const files = picks.map(([s]) => `shots4/${s}.png`);
const W = 390, H = 844;
const comps = [];
files.forEach((f, i) => {
  comps.push({ input: f, left: i * (W + 6), top: 6 });
});
await sharp({ create: { width: files.length * (W + 6) + 6, height: H + 12, channels: 3, background: '#111' } })
  .composite(comps).jpeg({ quality: 90 }).toFile('shots4/board.jpg');
console.log('board ok');