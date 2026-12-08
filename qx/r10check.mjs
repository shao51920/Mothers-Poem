import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();

const ten = ['lijiang-changwan','yuhou-lantian','mumianhua','xiwang-jinqiu','ren-zai-taxiang','chongyang-siqin','hanlu','dongzhi-23','xianshi-aishushi','chongyang-xiangqiuguang'];
for (const slug of ten) {
  await p.goto(`${BASE}/${slug}.html`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2200);
  const info = await p.evaluate(() => {
    const sec = document.querySelector('.poem');
    const verse = sec?.querySelector('.verse');
    const r = verse?.getBoundingClientRect();
    return {
      cls: sec?.className,
      title: document.querySelector('.title')?.textContent,
      verseX: r ? Math.round(r.left) : null,
      verseY: r ? Math.round(r.top) : null,
      verseW: r ? Math.round(r.width) : null,
      verseH: r ? Math.round(r.height) : null,
      vw: window.innerWidth, vh: window.innerHeight,
    };
  });
  console.log(`${slug.padEnd(26)} [${info.cls}] 诗块 x=${info.verseX} y=${info.verseY} w=${info.verseW} h=${info.verseH} (屏 ${info.vw}x${info.vh})`);
  await p.screenshot({ path: `shots4/s10-${slug}.png` });
}
await b.close();