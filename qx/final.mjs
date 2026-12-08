import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:4319';

const slugs = [
  'lijiang-changwan', 'yuhou-lantian', 'mumianhua', 'xiwang-jinqiu', 'ren-zai-taxiang',
  'chongyang-siqin', 'hanlu', 'dongzhi-23', 'xianshi-aishushi', 'chongyang-xiangqiuguang',
];

const b = await chromium.launch({ executablePath: EDGE, headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
let errCount = 0;
p.on('console', m => { if (m.type() === 'error') { errCount++; console.log('  CONSOLE ERR:', m.text().slice(0, 100)); } });
p.on('pageerror', e => { errCount++; console.log('  PAGEERR:', e.message.slice(0, 100)); });
const bad = [];
p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });

for (const slug of slugs) {
  await p.goto(`${BASE}/${slug}.html`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1200);
  const info = await p.evaluate(() => {
    const h1 = document.querySelector('h1.title');
    const cols = [...document.querySelectorAll('.verse .col')].map(c => c.textContent);
    const sig = document.querySelector('.sig')?.textContent;
    const seal = document.querySelector('.seal')?.textContent;
    const ai = document.querySelector('.ai-mark')?.textContent;
    const og = document.querySelector('meta[property="og:image"]')?.content;
    const desc = document.querySelector('meta[name="description"]')?.content.slice(0, 40);
    const nav = [...document.querySelectorAll('.btn.nav')].map(a => a.getAttribute('href'));
    return { h1: h1?.textContent, n: cols.length, first: cols[0], sig, seal, ai, og: og?.split('/').pop(), desc, nav };
  });
  const ok = info.h1 && info.n === 4 && info.sig === '严美珠' && info.seal === '美珠' && info.ai === 'AI 配图';
  console.log(`${ok ? '✓' : '✗'} ${slug.padEnd(26)} ${info.h1} | ${info.n}列 | sig=${info.sig} | ${info.og}`);
  if (!ok) console.log('   ', JSON.stringify(info));
}

// 404
await p.goto(`${BASE}/404.html`, { waitUntil: 'domcontentloaded' });
const t404 = await p.title();
console.log('404 title:', t404);

// 首页十屏
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const sections = await p.evaluate(() => document.querySelectorAll('.poem').length);
console.log('index sections:', sections);

console.log('\nconsole errors:', errCount, '| http>=400:', bad.length ? bad : 'none');
await b.close();