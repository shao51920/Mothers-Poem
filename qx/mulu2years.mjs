import fs from 'node:fs';
let b = fs.readFileSync('build.mjs', 'utf8');

const oldBlock = `const yearPanels = years.map(y => {
  const items = byYear.get(y).map(muluItem).join('');
  const span = \`\${byYear.get(y).length} 首\`;
  return \`
    <section class="mulu-panel" id="yr-\${y}" data-year="\${y}">
      <div class="mulu-panel-head">
        <span class="mulu-year"><b>\${y}</b><i>年</i></span>
        <span class="mulu-span">\${span}</span>
      </div>
      <div class="mulu-track">\${items}</div>
      <span class="mulu-arrow" aria-hidden="true"></span>
    </section>\`;
}).join('');`;

const newBlock = `// 每屏两个年份：上半新、下半旧（2026+2025 一格，2024+2023 一格……）
const yearGroups = [];
for (let i = 0; i < years.length; i += 2) {
  yearGroups.push(years.slice(i, i + 2));
}

const yearPanelOf = (y) => {
  const items = byYear.get(y).map(muluItem).join('');
  const span = \`\${byYear.get(y).length} 首\`;
  return \`
      <div class="mulu-half" id="yr-\${y}" data-year="\${y}">
        <div class="mulu-panel-head">
          <span class="mulu-year"><b>\${y}</b><i>年</i></span>
          <span class="mulu-span">\${span}</span>
        </div>
        <div class="mulu-track">\${items}</div>
      </div>\`;
};

const yearPanels = yearGroups.map((g, gi) => \`
    <section class="mulu-panel" id="grp-\${g[0]}">
      \${g.map(yearPanelOf).join('')}
      <span class="mulu-arrow" aria-hidden="true"></span>
    </section>\`).join('');`;

if (!b.includes(oldBlock)) { console.log('NOT FOUND'); process.exit(1); }
b = b.replace(oldBlock, newBlock);
fs.writeFileSync('build.mjs', b, 'utf8');
console.log('每屏两年份逻辑已写入');
