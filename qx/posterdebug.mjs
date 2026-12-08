import fs from 'node:fs';
const h = fs.readFileSync('p/p-e2ce1622d97d5669cb3c0a00.html', 'utf8');
const m = h.match(/data-lines="([^"]+)"/);
const raw = m[1]
  .replace(/&quot;/g, '"')
  .replace(/&amp;/g, '&')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>');
const lines = JSON.parse(raw);
console.log('列数:', lines.length);
const W = 1080, H = 1620;
const titleSize = 88, colSize = 68, gap = 40;
const x0 = W - 128;
// 模拟标题绘制
const step = (sz, sp) => sz * (1 + sp);
console.log('标题列 x=', x0, '字数', [...'庆祝元旦'].length, '底部 y=', 168 + [...'庆祝元旦'].length * step(titleSize, .16));
// 模拟每列
let x = x0 - titleSize - gap - 26;
lines.forEach((l, i) => {
  const bottom = 192 + [...l].length * step(colSize, .14);
  console.log(`列${i} x=${Math.round(x)} 字数=${[...l].length} 底部y=${Math.round(bottom)}  ${l}`);
  x -= colSize + gap;
});
console.log('落款 sigX=', x0, 'sigTop=', H - 392, ' → 与标题同列(x=952)，标题底部约', Math.round(168 + 5 * step(titleSize, .16)));
console.log('印章 y =', H - 392 + 38 * 3 * 1.34 + 22);