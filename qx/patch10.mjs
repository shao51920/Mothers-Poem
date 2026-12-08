import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');
const lines = a.split(/\r?\n/);

// 在 "// ---- 落款" 之前补回诗句绘制代码
let idx = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('// ---- 落款：与诗文同一列')) { idx = i; break; }
}
if (idx < 0) { console.log('anchor not found'); process.exit(1); }

const poemDraw = [
  '    // ---- 竖排正文：从右起排，记录每列最低点与最左列 x ----',
  '    let titleSize = 88, colSize = 68, gap = 40;',
  '    const topY = 168;',
  '    // 标题过长（>7字）自动缩字号，保证标题 + 诗句 + 落款都能排在画布内',
  '    const titleChars = [...(title || \'\')].length;',
  '    const maxTitleH = H * 0.42;',
  '    if (titleChars * titleSize * 1.16 > maxTitleH) {',
  '      titleSize = Math.floor(maxTitleH / (titleChars * 1.16));',
  '      titleSize = Math.max(titleSize, 44);',
  '    }',
  '    let maxBottom = topY;      // 诗块最底部 y',
  '    let minX = W - 128;        // 诗句最左列 x（最后一行所在列）',
  '',
  '    let x = W - 128;',
  "    const titleBottom = drawVertical(g, title, x, topY, titleSize, '#1b1a17', .16, '500');",
  '    maxBottom = Math.max(maxBottom, titleBottom);',
  '    x -= titleSize + gap + 26;',
  '    for (const line of lines) {',
  "      const btm = drawVertical(g, line, x, topY + 24, colSize, '#2f2c27', .14);",
  '      maxBottom = Math.max(maxBottom, btm);',
  '      minX = x;',
  '      x -= colSize + gap;',
  '    }',
  '',
];
lines.splice(idx, 0, ...poemDraw);

fs.writeFileSync('assets/app.js', lines.join('\n'), 'utf8');
console.log('poem draw restored at line', idx + 1);
console.log('drawVertical title:', fs.readFileSync('assets/app.js','utf8').includes('drawVertical(g, title'));