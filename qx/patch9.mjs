import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');
const lines = a.split(/\r?\n/);

// 找到落款块：从 "// ---- 落款" 到 drawVertical 落款那行
let s = -1, e = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('落款') && lines[i].includes('----') && s < 0) { s = i; }
  if (s >= 0 && lines[i].includes("drawVertical(g, '严美珠'")) { e = i; break; }
}
if (s < 0 || e < 0) { console.log('落款 block not found', s, e); process.exit(1); }
console.log('落款块行号:', s, '-', e);

const block = [
  '    // ---- 落款：与诗文同一列（跟在最后一列诗句下方），不另起一列 ----',
  '    const sigSize = 38;',
  '    const sealBox = 72;',
  '    const sigGapY = 34;                                   // 与诗句末字的间距',
  '    const sigNeed = sigSize * 3 * 1.30 + 14 + sealBox;    // 落款+印 的总高',
  '    // 落款 x：跟最后一句诗同一列（minX 是诗句最左列，也就是最后一行所在列）',
  '    const sigX = minX;',
  '    let sigTop = maxBottom + sigGapY;',
  '    // 兜底：底部放不下时上收，但仍在诗块下方、同列',
  '    if (sigTop + sigNeed > H - 108) sigTop = H - 108 - sigNeed;',
  "    drawVertical(g, '严美珠', sigX, sigTop, sigSize, '#3d3a34', .34);",
];
lines.splice(s, e - s + 1, ...block);

// 印章位置跟着调整（原来引用 sigTop/sigX，保持兼容）
let out = lines.join('\n');
fs.writeFileSync('assets/app.js', out, 'utf8');
console.log('落款已改为同列');
console.log('has sigX = minX:', out.includes('const sigX = minX;'));