import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
const p = await ctx.newPage();

const slugs = ['hanlu', 'xianshi-aishushi', 'dongzhi-23', 'chongyang-siqin'];
for (const s of slugs) {
  await p.goto(`${BASE}/${s}.html`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2600);
  await p.screenshot({ path: `shots4/${s}.png` });
}
// 检查按钮文案与顶栏
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const check = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('.btn')].map(b => b.textContent.trim());
  const topRight = document.querySelector('.topbar span');
  const icon = document.querySelector('link[rel="icon"]')?.href;
  return { btns, topRight: topRight ? topRight.textContent : null, icon };
});
console.log(JSON.stringify(check, null, 1));
await b.close();