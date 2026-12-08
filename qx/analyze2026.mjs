import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

// 读清单：文件 → tid
const manifest = JSON.parse(fs.readFileSync('2026年全部19首诗配图/2026诗作配图清单.json', 'utf8'));
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));

// tid → slug（与 build 一致）
const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const featured = new Set(poems.map(p => p.slug));
const slugByTid = new Map(poems.filter(p => p.tid).map(p => [p.tid, p.slug]));
const bodyKey = s => (s || '').replace(/[^一-龥]/g, '');
const bodyToSlug = new Map(poems.map(p => [bodyKey(p.body), p.slug]));
let anonN = 0;
for (const p of all) {
  if (p.slug) continue;
  p.slug = slugByTid.get(p.tid) || bodyToSlug.get(bodyKey(p.body)) || `p-${p.tid || ++anonN}`;
}

async function zoneStats(file, W, H, ci, ri) {
  const w = Math.floor(W / 3), h = Math.floor(H / 3);
  const left = Math.min(ci * w, W - w), top = Math.min(ri * h, H - h);
  const buf = await sharp(file)
    .extract({ left, top, width: w, height: h })
    .greyscale().raw().toBuffer({ resolveWithObject: true });
  const d = buf.data;
  let sum = 0;
  for (let i = 0; i < d.length; i++) sum += d[i];
  const mean = sum / d.length;
  let v = 0;
  for (let i = 0; i < d.length; i++) v += (d[i] - mean) ** 2;
  return { mean: Math.round(mean), sd: Math.round(Math.sqrt(v / d.length)) };
}

const out = [];
for (const item of manifest) {
  const p = all.find(x => x.tid === item.tid);
  const slug = p ? p.slug : ('p-' + item.tid);
  const file = `2026年全部19首诗配图/${item.file}`;
  const { width: W, height: H } = await sharp(file).metadata();
  const rows = [];
  for (const [ri, rn] of ['上', '中', '下'].entries()) {
    for (const [ci, cn] of ['左', '中', '右'].entries()) {
      const s = await zoneStats(file, W, H, ci, ri);
      rows.push({ zone: cn + rn, mean: s.mean, sd: s.sd });
    }
  }
  // 干净区 = 亮且均匀；重区 = 暗或纹理复杂
  const clean = [...rows].sort((a, b) => (b.mean - b.sd) - (a.mean - a.sd)).slice(0, 2);
  const busy = [...rows].sort((a, b) => (a.mean - a.sd) - (b.mean - b.sd)).slice(0, 2);
  const line = rows.map(z => `${z.zone}:${z.mean}/${z.sd}`).join(' ');
  console.log(`${item.title.padEnd(14)} [${W}x${H}]`);
  console.log(`   ${line}`);
  console.log(`   → 最干净: ${clean.map(z => z.zone).join(' ')}  最重: ${busy.map(z => z.zone).join(' ')}`);
  out.push({ slug, tid: item.tid, title: item.title, file, clean: clean.map(z => z.zone), busy: busy.map(z => z.zone), W, H });
}
fs.writeFileSync('qx/analysis-2026.json', JSON.stringify(out, null, 1), 'utf8');
console.log('\n已保存 qx/analysis-2026.json');