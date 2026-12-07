import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = 'file:///D:/UserFiles/deepseek-harness/default-workspace/poem-site/index.html';

const b = await chromium.launch({ executablePath: EDGE, headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
await p.goto(URL);
await p.click('#btnV');
await p.waitForTimeout(600);
const info = await p.evaluate(() => {
  const v = document.querySelector('.verse');
  const w = document.querySelector('.wrap');
  const cs = getComputedStyle(v);
  return {
    verseRect: v.getBoundingClientRect().toJSON(),
    verseScroll: { h: v.scrollHeight, w: v.scrollWidth },
    wrapRect: w.getBoundingClientRect().toJSON(),
    height: cs.height,
    writingMode: cs.writingMode,
    display: cs.display,
    bodyClass: document.body.className
  };
});
console.log(JSON.stringify(info, null, 2));
await b.close();