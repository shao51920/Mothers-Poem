import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

// 对 2026 的 18 张新图，做细网格亮度分析（5列 x 7行），找出真正的留白区域
const manifest = JSON.parse(fs.readFileSync('2026年全部19首诗配图/2026诗作配图清单.json', 'utf8'));
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const featured = new Set(poems.map(p => p.slug));
const slugByTid = new Map(poems.filter(p => p.tid).map(p => [p.tid, p.slug]));
const bodyKey = s => (s || '').replace(/[^一-龥]/g, '');
const bodyToSlug = new Map(poems.map(p => [bodyKey(p.body), p.slug]));
for (const p of all) {
  if (!p.slug) p.slug = slugByTid.get(p.tid) || bodyToSlug.get(bodyKey(p.body)) || `p-${p.tid}`;
}

const COLS = 5, ROWS = 7;
async function zone(file, W, H, ci, ri) {
  const cw = Math.floor(W / COLS), ch = Math.floor(H / ROWS);
  const left = Math.min(ci * cw, W - cw), top = Math.min(ri * ch, H - ch);
  const buf = await sharp(file).extract({ left, top, width: cw, height: ch })
    .greyscale().raw().toBuffer({ resolveWithObject: true });
  const d = buf.data;
  let sum = 0;
  for (let i = 0; i < d.length; i++) sum += d[i];
  const mean = sum / d.length;
  let v = 0;
  for (let i = 0; i < d.length; i++) v += (d[i] - mean) ** 2;
  return { mean: Math.round(mean), sd: Math.round(Math.sqrt(v / d.length)) };
}

const result = [];
for (const item of manifest) {
  const p = all.find(x => x.tid === item.tid);
  if (!p || featured.has(p.slug)) continue;
  const file = `2026年全部19首诗配图/${item.file}`;
  const { width: W, height: H } = await sharp(file).metadata();
  const grid = [];
  for (let ri = 0; ri < ROWS; ri++) {
    const row = [];
    for (let ci = 0; ci < COLS; ci++) row.push(await zone(file, W, H, ci, ri));
    grid.push(row);
  }
  // 干净度 = mean - sd（越亮越均匀越干净）
  // 找最干净的连续 4x3 区块作为文字区（诗通常 4-5 列 x 5 行）
  const score = (r, c) => {
    // 以 (r,c) 为左上角，评估 4 行 x 3 列
    let s = 0, n = 0, minMean = 255;
    for (let dr = 0; dr < 4; dr++) for (let dc = 0; dc < 3; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr >= ROWS || cc >= COLS) continue;
      const z = grid[rr][cc];
      s += z.mean - z.sd; n++;
      minMean = Math.min(minMean, z.mean);
    }
    return n ? (s / n) * 0.7 + minMean * 0.3 : -999;
  };
  let best = { r: 0, c: 1, s: -999 };
  for (let r = 0; r <= ROWS - 4; r++) for (let c = 0; c <= COLS - 3; c++) {
    const s = score(r, c);
    if (s > best.s) best = { r, c, s };
  }
  // 顶部两行平均亮度（判断上部是否整体留白）
  const topRowsMean = [];
  for (let ri = 0; ri < 3; ri++) {
    let m = 0;
    for (let ci = 0; ci < COLS; ci++) m += grid[ri][ci].mean;
    topRowsMean.push(Math.round(m / COLS));
  }
  // 三分区（上中下）每区左右中平均
  const rowBand = (from, to) => {
    const out = [];
    for (let c = 0; c < 3; c++) {
      let m = 0, n = 0;
      const c0 = Math.floor(c * COLS / 3), c1 = Math.floor((c + 1) * COLS / 3);
      for (let r = from; r < to; r++) for (let cc = c0; cc < c1; cc++) { m += grid[r][cc].mean; n++; }
      out.push(Math.round(m / n));
    }
    return out;   // [左,中,右] 平均亮度
  };
  const top = rowBand(0, 2), mid = rowBand(2, 5), bot = rowBand(5, 7);
  result.push({
    slug: p.slug, title: item.title,
    best: { row: best.r, col: best.c, cols: 3, rows: 4 },
    top, mid, bot,
    // 文字区左上角在整图的比例坐标
    xPct: +(best.c / COLS * 100).toFixed(1),
    yPct: +(best.r / ROWS * 100).toFixed(1),
    // 文字区宽度占图比
    wPct: +(3 / COLS * 100).toFixed(1),
  });
  console.log(`${item.title.padEnd(14)} 最佳区块 col${best.c}/row${best.r} → x${(best.c/COLS*100).toFixed(0)}% y${(best.r/ROWS*100).toFixed(0)}%  上[${top}] 中[${mid}] 下[${bot}]`);
}
fs.writeFileSync('qx/grid2026.json', JSON.stringify(result, null, 1), 'utf8');
console.log('\n已存 qx/grid2026.json');