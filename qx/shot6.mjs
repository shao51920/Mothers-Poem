import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

// 监听 mp3 请求
const reqs = [];
p.on('response', r => { if (r.url().includes('poem-music')) reqs.push({ url: r.url(), status: r.status() }); });

await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
await p.click('[data-action="music"]');
await p.waitForTimeout(2500);

// 通过 evaluate 检查内存中的 audio（通过闭包无法直接拿，改用钩子法：查 performance entries）
const perf = await p.evaluate(() => performance.getEntriesByType('resource').map(e => e.name).filter(n => n.includes('poem-music')));
const btnState = await p.evaluate(() => document.querySelector('[data-action="music"]').classList.contains('on'));
console.log('音乐请求:', JSON.stringify(reqs));
console.log('performance 记录:', JSON.stringify(perf));
console.log('按钮状态 on:', btnState);
await b.close();