import fs from 'node:fs';
import path from 'node:path';

const SRC = 'C:/Users/qingye/AppData/Local/Temp/dl2';
const DST = 'D:/UserFiles/deepseek-harness/default-workspace/poem-site/img';

// 按联系表画面 + 群消息归属核对后的对应关系
// 联系表顺序（4列×3行）：
//  [1] 城市天际线+红旗+帆船  → APEC峰会
//  [2] 雪山梅枝+暖日         → 大雪安康
//  [3] 新楼旧屋晨光          → 人生有个好心态
//  [4] 山村梯田溪流          → 南北大雪
//  [5] 远山晚霞梅枝          → 小雪
//  [6] 深圳楼群+朱日+海湾    → 贺26年APEC峰会（OpenCode）
//  [7] 背书包孩童走向校门    → 小宝贝上小学啦
//  [8] 万里雪原雪山          → 大雪 12.5
//  [9] 苍松+红旗+朝霞        → 国庆节怀英烈
// [10] 新楼旧屋晨光(另一版)  → 人生有个好心态（备选）
// [11] 梅枝暖日              → 南北大雪（备选）
// [12] 雪村梅枝              → 大雪安康（备选）

const MAP = [
  // 最终选定 8 张
  { file: '0IK2MowhiY3BlWSP.webp',       slug: 'sns_20261207212500', note: '大雪安康' },
  { file: 'nukBnhVmZFniWqOa.webp',       slug: 'sns_20261207065200', note: '南北大雪' },
  { file: 'D3ynwT_pEyV0AR9N.webp',       slug: 'sns_20261205223000', note: '大雪 12.5' },
  { file: 'SXvg3wWsgurEY4AL.webp',       slug: 'sns_20261129104000', note: '人生有个好心态' },
  { file: 'x4NKHMpstKsYOPm-.webp',       slug: 'sns_20261121230400', note: '小雪' },
  { file: 'KN_7FuvUrTD8K9PC.webp',       slug: 'sns_20261119224500', note: '贺26年APEC峰会' },
  { file: 'MX5mZZTYU0PC7IkP.webp',       slug: 'sns_20261002132500', note: '国庆节怀英烈' },
  { file: 'GqD3MuXAH2JSL_pQ.webp',       slug: 'sns_20260901170800', note: '小宝贝上小学啦' },
];

console.log('入站检查：\n');
let ok = 0;
for (const m of MAP) {
  const src = path.join(SRC, m.file);
  if (!fs.existsSync(src)) {
    console.log(`  ✗ 缺文件 ${m.file}`);
    continue;
  }
  const dst = path.join(DST, m.slug + '.webp');
  fs.copyFileSync(src, dst);
  const kb = Math.round(fs.statSync(dst).size / 1024);
  console.log(`  ✓ ${m.note.padEnd(16)} → img/${m.slug}.webp  ${kb}KB`);
  ok++;
}
console.log(`\n已入站 ${ok} 张`);
