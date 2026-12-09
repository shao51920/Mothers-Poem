import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const used = new Set();

// 扫描所有 HTML 里引用的 assets/img/<slug>-{1200,800,og}
function scan(dir) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      if (f === 'node_modules' || f === '.git' || f === 'art2026' || f === 'agnes-out' ||
          f === 'shots' || /^shots\d+$/.test(f) || f === 'assets') continue;
      scan(full);
      continue;
    }
    if (!f.endsWith('.html')) continue;
    const h = fs.readFileSync(full, 'utf8');
    for (const m of h.matchAll(/assets\/img\/([A-Za-z0-9_-]+)-(?:1200|800|og)\.(?:webp|jpg)/g)) used.add(m[1]);
  }
}
scan(root);

// 首页今日推荐的候选池也引用了一批图（在 __TODAY_POOL__ JSON 里）
const idxHtml = fs.readFileSync('index.html', 'utf8');
for (const m of idxHtml.matchAll(/"i":"([A-Za-z0-9_-]+)"/g)) used.add(m[1]);

const all = fs.readdirSync('assets/img').filter(f => f.endsWith('-1200.webp')).map(f => f.replace('-1200.webp', ''));
const unused = all.filter(x => !used.has(x));

console.log('衍生图套数:', all.length, ' 被引用:', all.length - unused.length, ' 未引用:', unused.length);
if (unused.length) {
  console.log('\n未引用列表:');
  for (const u of unused) console.log('  ' + u);
}

if (process.argv.includes('--delete')) {
  let n = 0, bytes = 0;
  for (const s of unused) {
    for (const ext of ['-1200.webp', '-800.webp', '-og.jpg']) {
      const p = `assets/img/${s}${ext}`;
      if (fs.existsSync(p)) { bytes += fs.statSync(p).size; fs.unlinkSync(p); n++; }
    }
  }
  console.log(`\n已删除 ${n} 个文件，释放 ${(bytes / 1024 / 1024).toFixed(2)} MB`);
}
