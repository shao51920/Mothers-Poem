import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');

const oldBlock = `    // 朱印：紧接落款下方，底部与诗句齐平
    const bx = sigX - sealBox / 2;
    const by = sigTop + sigTextH + sealGap;
    g.fillStyle = '#a63a2f';
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, sealBox, sealBox, 4); else g.rect(bx, by, sealBox, sealBox);
    g.fill();
    g.fillStyle = '#f7f3e9';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = \`500 \${sealBox * .38}px "KaiShu","KaiTi","STKaiti",楷体,serif\`;
    g.fillText(seal[0], bx + sealBox / 2, by + sealBox * .28);
    g.fillText(seal[1] || '', bx + sealBox / 2, by + sealBox * .70);`;

const newBlock = `    // 朱印：贴真实「严美珠印」印章图（与网页一致），紧接落款下方
    const bx = sigX - sealBox / 2;
    const by = sigTop + sigTextH + sealGap;
    if (sealImg && sealImg.complete && sealImg.naturalWidth > 0) {
      g.drawImage(sealImg, bx, by, sealBox, sealBox);
    } else {
      // 兜底：图片没加载出来时用红色方块
      g.fillStyle = '#a63a2f';
      g.beginPath();
      if (g.roundRect) g.roundRect(bx, by, sealBox, sealBox, 3); else g.rect(bx, by, sealBox, sealBox);
      g.fill();
      g.fillStyle = '#f7f3e9';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = \`500 \${sealBox * .38}px "KaiShu","KaiTi","STKaiti",楷体,serif\`;
      g.fillText(seal[0], bx + sealBox / 2, by + sealBox * .28);
      g.fillText(seal[1] || '', bx + sealBox / 2, by + sealBox * .70);
    }`;

if (!a.includes(oldBlock)) { console.log('BLOCK NOT FOUND'); process.exit(1); }
a = a.replace(oldBlock, newBlock);

// 在 makePoster 里加载印章图（与 ensureKaiFont 一起）
a = a.replace(
  `  async function makePoster() {
    await ensureKaiFont();`,
  `  // 印章图（懒加载，海报用）
  let sealImg = null;
  function loadSealImg() {
    if (sealImg) return Promise.resolve(sealImg);
    return new Promise((res) => {
      const im = new Image();
      const ROOT = document.body.dataset.root || '';
      im.onload = () => { sealImg = im; res(im); };
      im.onerror = () => { sealImg = null; res(null); };
      im.src = ROOT + 'assets/img/seal.png';
    });
  }

  async function makePoster() {
    await ensureKaiFont();
    await loadSealImg();`
);

fs.writeFileSync('assets/app.js', a, 'utf8');
console.log('seal image in poster:', a.includes('g.drawImage(sealImg, bx, by, sealBox, sealBox);'));
console.log('loadSealImg:', a.includes('function loadSealImg()'));