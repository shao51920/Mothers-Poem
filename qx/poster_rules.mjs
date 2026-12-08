import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');

// 在诗文绘制循环里加竖线：每列左侧一条，与单页 rules 一致
const oldLoop = `    let x = W - 128;
    const titleBottom = drawVertical(g, title, x, topY, titleSize, '#1b1a17', .16, '500');
    maxBottom = Math.max(maxBottom, titleBottom);
    x -= titleSize + gap + 26;
    for (const line of lines) {
      const btm = drawVertical(g, line, x, topY + 24, colSize, '#2f2c27', .14);
      maxBottom = Math.max(maxBottom, btm);
      minX = x;
      x -= colSize + gap;
    }`;

const newLoop = `    let x = W - 128;

    // ---- 竖线：与单页 rules 一致，每列左侧一条 ----
    const RULE_COLOR = 'rgba(30,29,26,.13)';
    const RULE_W = 1.6;
    const ruleX = (cx, size) => cx - size * 0.62;   // 列左缘
    const drawRule = (cx, size, top, bottom) => {
      g.strokeStyle = RULE_COLOR;
      g.lineWidth = RULE_W;
      g.beginPath();
      g.moveTo(ruleX(cx, size), top);
      g.lineTo(ruleX(cx, size), bottom);
      g.stroke();
    };

    // 标题列（不画竖线，与网页 .verse .title{border-left:none} 一致）
    const titleBottom = drawVertical(g, title, x, topY, titleSize, '#1b1a17', .16, '500');
    maxBottom = Math.max(maxBottom, titleBottom);
    x -= titleSize + gap + 26;

    // 诗句各列：先画竖线，再画字
    for (const line of lines) {
      const lineTop = topY + 24;
      const charCount = [...line].length;
      const lineBottom = lineTop + charCount * colSize * 1.14;
      drawRule(x, colSize, lineTop - 10, lineBottom + 6);
      const btm = drawVertical(g, line, x, lineTop, colSize, '#2f2c27', .14);
      maxBottom = Math.max(maxBottom, btm);
      minX = x;
      x -= colSize + gap;
    }`;

if (!a.includes(oldLoop)) { console.log('loop not found'); process.exit(1); }
a = a.replace(oldLoop, newLoop);

// 落款列也加竖线：在落款绘制后画
const oldSig = `    drawVertical(g, '严美珠', sigX, sigTop, sigSize, '#3d3a34', .34);`;
const newSig = `    // 落款列竖线（与单页 .siggroup 一致）
    drawRule(sigX, sigSize, sigTop - 8, maxBottom + 4);
    drawVertical(g, '严美珠', sigX, sigTop, sigSize, '#3d3a34', .34);`;

if (!a.includes(oldSig)) { console.log('sig not found'); process.exit(1); }
a = a.replace(oldSig, newSig);

fs.writeFileSync('assets/app.js', a, 'utf8');
console.log('诗句竖线:', a.includes('drawRule(x, colSize'));
console.log('落款竖线:', a.includes('drawRule(sigX, sigSize'));
