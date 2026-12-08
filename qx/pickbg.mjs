import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

// 评估现有配图的"素净度"：整体亮度高、方差低、上中部空白多 → 适合做通用背景
const files = fs.readdirSync('img').filter(f => /\.(png|webp)$/.test(f));
const rows = [];
for (const f of files) {
  const path = 'img/' + f;
  const { width: W, height: H } = await sharp(path).metadata();
  const buf = await sharp(path).greyscale().resize({ width: 200 }).raw().toBuffer({ resolveWithObject: true });
  const d = buf.data;
  let sum = 0;
  for (let i = 0; i < d.length; i++) sum += d[i];
  const mean = sum / d.length;
  let v = 0;
  for (let i = 0; i < d.length; i++) v += (d[i] - mean) ** 2;
  const sd = Math.sqrt(v / d.length);

  // 上 1/3 区域亮度（做背景时文字要压这里）
  const topH = Math.floor(buf.info.height / 3);
  let tsum = 0, tn = 0;
  for (let y = 0; y < topH; y++) {
    for (let x = 0; x < buf.info.width; x++) {
      tsum += d[y * buf.info.width + x]; tn++;
    }
  }
  const topMean = tsum / tn;

  rows.push({ f, W, H, mean: Math.round(mean), sd: Math.round(sd), topMean: Math.round(topMean), score: Math.round(topMean - sd * 0.8) });
}
rows.sort((a, b) => b.score - a.score);
console.log('最适合做统一背景的候选（分数越高越素净、上部越空）：');
for (const r of rows.slice(0, 8)) {
  console.log(`  ${r.score}  ${r.f}  ${r.W}x${r.H}  整体${r.mean}/sd${r.sd}  上部${r.topMean}`);
}