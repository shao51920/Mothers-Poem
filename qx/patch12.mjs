import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');
const lines = a.split(/\r?\n/);

// 替换落款块
let s = -1, e = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('// ---- 落款') && s < 0) s = i;
  if (s >= 0 && lines[i].includes("drawVertical(g, '严美珠'")) { e = i; break; }
}
if (s < 0 || e < 0) { console.log('block not found', s, e); process.exit(1); }

const block = [
  '    // ---- 落款：放在最后一句诗的左边一列，底部与诗句末字齐平（不超出该句）----',
  '    const sigSize = 38;',
  '    const sealBox = 64;',
  '    // 与单页一致：落款在诗句最左列再往左一列',
  '    const sigX = minX - (colSize + gap);',
  '    // 落款竖排总高 = 3字 + 间距；底部对齐诗句末字底部',
  '    const sigTextH = sigSize * 3 * 1.30;',
  '    const sigTop = maxBottom - sigTextH;',
  "    drawVertical(g, '严美珠', sigX, sigTop, sigSize, '#3d3a34', .34);",
  '',
  '    // 朱印：落在落款正下方（不超出诗句底部）',
  '    const bx = sigX - sealBox / 2;',
  '    const by = maxBottom + 8;',
  '    g.fillStyle = \'#a63a2f\';',
  '    g.beginPath();',
  '    if (g.roundRect) g.roundRect(bx, by, sealBox, sealBox, 4); else g.rect(bx, by, sealBox, sealBox);',
  '    g.fill();',
  '    g.fillStyle = \'#f7f3e9\';',
  "    g.textAlign = 'center'; g.textBaseline = 'middle';",
  '    g.font = `500 ${sealBox * .38}px "Noto Serif SC","Songti SC",serif`;',
  '    g.fillText(seal[0], bx + sealBox / 2, by + sealBox * .28);',
  "    g.fillText(seal[1] || '', bx + sealBox / 2, by + sealBox * .70);",
];
lines.splice(s, e - s + 1, ...block);

// 后续印章块要删掉（已经内联在上面）
let out = lines.join('\n');
// 删除重复的旧印章块
out = out.replace(/\n    \/\/ 朱印：落在落款正下方\n    const bx = sigX - sealBox \/ 2;\n    const by = sigTop \+ sigSize \* 3 \* 1\.30 \+ 16;[\s\S]*?g\.fillText\(seal\[1\] \|\| '', bx \+ sealBox \/ 2, by \+ sealBox \* \.70\);\n/, '\n');

fs.writeFileSync('assets/app.js', out, 'utf8');
console.log('sigX = minX - (colSize+gap):', out.includes('const sigX = minX - (colSize + gap);'));
console.log('sigTop aligned:', out.includes('const sigTop = maxBottom - sigTextH;'));