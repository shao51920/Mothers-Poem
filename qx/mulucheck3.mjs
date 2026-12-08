import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [], audioReqs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('request', r => { if (r.url().includes('.mp3')) audioReqs.push(r.url().split('/').pop()); });
p.on('pageerror', e => errs.push('PAGEERR ' + e.message));

// 目录页
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
const mulu = await p.evaluate(() => {
  const rows = [...document.querySelectorAll('.mulu-row')];
  const firstRow = rows[0];
  const items = firstRow ? firstRow.querySelectorAll('.mulu-item').length : 0;
  const year = firstRow ? firstRow.querySelector('.mulu-year')?.textContent : '';
  const trackScrollable = firstRow ? (() => { const t = firstRow.querySelector('.mulu-track'); return t ? t.scrollWidth > t.clientWidth : false; })() : false;
  const hasShare = !!document.querySelector('[data-action="share"]');
  const hasPoster = !!document.querySelector('[data-action="poster"]');
  const arrow = !!firstRow?.querySelector('.mulu-year')?.classList.contains('mulu-year');
  return { rows: rows.length, firstRowTitle: year, firstRowItems: items, firstRowScrollable: trackScrollable, hasShare, hasPoster };
});
console.log('目录页:', JSON.stringify(mulu));
await p.screenshot({ path: 'shots4/mulu-full.png', fullPage: true });
await p.waitForTimeout(800);
await p.screenshot({ path: 'shots4/mulu-top.png' });

// 音乐自动播放验证（点击任意处触发 unmute）
await p.tap('body', { position: { x: 200, y: 400 } });
await p.waitForTimeout(1500);
const audioState = await p.evaluate(() => {
  const btn = document.querySelector('[data-action="music"]');
  return { btnOn: btn?.classList.contains('on'), hasAudioEl: !!document.querySelector('audio') };
});
console.log('音乐状态(点击后):', JSON.stringify(audioState));
console.log('mp3 请求:', audioReqs.length ? audioReqs : '无（可能被拦截）');
console.log('console errors:', errs.length ? errs : '无');
await b.close();