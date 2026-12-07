import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = 'file:///D:/UserFiles/deepseek-harness/default-workspace/poem-site/index2.html';

const b = await chromium.launch({ executablePath: EDGE, headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(URL);
await p.waitForTimeout(2500);
const info = await p.evaluate(() => {
  const q = s => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) }; };
  return {
    innerHeight, svh: window.visualViewport ? window.visualViewport.height : null,
    scene: q('.scene'), content: q('.content'), seal: q('.seal'), verse: q('.verse'),
    contentCS: (() => { const c = getComputedStyle(document.querySelector('.content')); return { alignContent: c.alignContent, height: c.height, paddingBottom: c.paddingBottom, display: c.display }; })()
  };
});
console.log(JSON.stringify(info, null, 2));
await b.close();