import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');

// 1. drawVertical 改用楷书
a = a.replace(
  'g.font = `${weight} ${size}px "Noto Serif SC","Songti SC",STSong,serif`;',
  'g.font = `${weight} ${size}px "KaiShu","KaiTi","STKaiti","Kaiti SC",楷体,serif`;'
);

// 2. 印章文字也改楷书
a = a.replace(
  'g.font = `500 ${sealBox * .38}px "Noto Serif SC","Songti SC",serif`;',
  'g.font = `500 ${sealBox * .38}px "KaiShu","KaiTi","STKaiti",楷体,serif`;'
);

// 3. 品牌胶囊文字改楷书
a = a.replace(
  'g.font = `500 ${fs2}px "Noto Serif SC","Songti SC",serif`;',
  'g.font = `500 ${fs2}px "KaiShu","KaiTi","STKaiti",楷体,serif`;'
);

// 4. 页脚日期改楷书
a = a.replace(
  'g.font = \'400 28px "Noto Serif SC","Songti SC",serif\';',
  'g.font = \'400 28px "KaiShu","KaiTi","STKaiti",楷体,serif\';'
);
a = a.replace(
  'g.font = \'400 22px "Noto Serif SC","Songti SC",serif\';',
  'g.font = \'400 22px "KaiShu","KaiTi","STKaiti",楷体,serif\';'
);

// 5. 生成海报前先确保楷书字体已加载进 canvas（document.fonts.load）
a = a.replace(
  '  async function makePoster() {',
  `  async function ensureKaiFont() {
    try {
      // 触发 canvas 使用前加载楷书，避免画布回落成宋体
      if (document.fonts && document.fonts.load) {
        await document.fonts.load('400 68px KaiShu', '永');
        await document.fonts.load('500 88px KaiShu', '永');
        await document.fonts.ready;
      }
    } catch (e) { /* 忽略 */ }
  }

  async function makePoster() {
    await ensureKaiFont();`
);

fs.writeFileSync('assets/app.js', a, 'utf8');
console.log('drawVertical kai:', a.includes('"KaiShu","KaiTi","STKaiti","Kaiti SC",楷体,serif`;'));
console.log('ensureKaiFont:', a.includes('ensureKaiFont'));