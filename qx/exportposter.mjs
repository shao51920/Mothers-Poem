import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

await p.goto(`${BASE}/p/p-e2ce1622d97d5669cb3c0a00.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
await p.evaluate(() => document.querySelector('[data-action="poster"]').click());
await p.waitForTimeout(3000);
const dataUrl = await p.evaluate(() => document.querySelector('.sheet img')?.src || '');
if (!dataUrl.startsWith('data:image')) { console.log('no poster', dataUrl.slice(0, 60)); await b.close(); process.exit(0); }
const b64 = dataUrl.split(',')[1];
fs.writeFileSync('shots4/poster-now.jpg', Buffer.from(b64, 'base64'));
console.log('saved shots4/poster-now.jpg', fs.statSync('shots4/poster-now.jpg').size, 'bytes');
await b.close();