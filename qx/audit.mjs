import fs from 'node:fs';

// 1. 检查 p/ 单页是否有 any 残留的窄布局/异常
const pFiles = fs.readdirSync('p').filter(f => f.endsWith('.html'));
let plainIssue = 0;
for (const f of pFiles) {
  const h = fs.readFileSync(`p/${f}`, 'utf8');
  if (h.includes('col-wrap')) { console.log('col-wrap 残留:', f); plainIssue++; }
  if (!h.includes('poem plain')) { console.log('非 plain 类:', f); plainIssue++; }
}
console.log('p/ 单页问题数:', plainIssue);

// 2. 精选页检查
const f10 = fs.readdirSync('.').filter(f => /\.html$/.test(f) && !['404.html', 'index.html', 'mulu.html'].includes(f) && fs.statSync(f).size > 3000);
console.log('根目录诗页数:', f10.length);

// 3. OG 图检查
let ogMissing = 0;
for (const f of f10) {
  const slug = f.replace('.html', '');
  if (!fs.existsSync(`assets/img/${slug}-og.jpg`)) { console.log('缺 OG 图:', slug); ogMissing++; }
}
console.log('缺 OG 图:', ogMissing);

// 4. 音乐体积总结
const musics = ['music-canon.mp3', 'music-liuguang.mp3', 'music-qingjing.mp3'];
let total = 0;
for (const m of musics) {
  if (fs.existsSync(`assets/${m}`)) { const s = fs.statSync(`assets/${m}`).size; total += s; console.log(`${m}: ${(s / 1048576).toFixed(1)}MB`); }
  else console.log(`缺音乐: ${m}`);
}
console.log(`音乐合计: ${(total / 1048576).toFixed(1)}MB`);

// 5. 每首诗的 AI 配图标注、分享按钮都齐全吗
const idx = fs.readFileSync('index.html', 'utf8');
console.log('\n首页含 siggroup:', (idx.match(/siggroup/g) || []).length, '处');
console.log('首页含 ai-mark:', (idx.match(/ai-mark/g) || []).length, '处');
console.log('首页含 seal:', (idx.match(/class="seal"/g) || []).length, '处');

// 6. sitemap 只含精选 10 首还是全量？
const sm = fs.readFileSync('sitemap.xml', 'utf8');
console.log('\nsitemap URL 数:', (sm.match(/<loc>/g) || []).length);
console.log('sitemap 含 p/:', sm.includes('/p/'));