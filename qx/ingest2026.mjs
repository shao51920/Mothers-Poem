import fs from 'node:fs';
import path from 'node:path';

const SRC = 'C:/Users/qingye/AppData/Local/Temp/dl2';
const DST = 'D:/UserFiles/deepseek-harness/default-workspace/poem-site/img';

// 2026 年 7 首新诗配图（按群消息 #137~#148 交付记录 + 画面核对）
const MAP = [
  // 第1首 大雪安康 —— 我交的（1168×2076，雪山梅枝暖日）
  { file: '0IK2MowhiY3BlWSP.webp', slug: 'sns_20261207212500', note: '大雪安康' },
  // 第2首 南北大雪 —— WorkBuddy 交的（岭南暖阳+花木）
  { file: 'nukBnhVmZFniWqOa.webp', slug: 'sns_20261207065200', note: '南北大雪' },
  // 第3首 大雪 12.5 —— Doubao 交的（万里雪原）
  { file: 'D3ynwT_pEyV0AR9N.webp', slug: 'sns_20261205223000', note: '大雪' },
  // 第4首 人生有个好心态 —— Muse 交的（新楼旧屋晨光）
  { file: 'SXvg3wWsgurEY4AL.webp', slug: 'sns_20261129104000', note: '人生有个好心态' },
  // 第5首 小雪 —— 我交的（寒梅小雪）
  { file: 'x4NKHMpstKsYOPm-.webp', slug: 'sns_20261121230400', note: '小雪' },
  // 第6首 贺26年APEC峰会 —— OpenCode 终稿（深圳楼群+朱日+海湾）
  { file: 'KN_7FuvUrTD8K9PC.webp', slug: 'sns_20261119224500', note: '贺26年APEC峰会' },
  // 第7首 国庆节怀英烈 —— WorkBuddy 交的（苍松红旗朝霞）
  { file: 'MX5mZZTYU0PC7IkP.webp', slug: 'sns_20261002132500', note: '国庆节怀英烈' },
  // 第8首 小宝贝上小学啦 —— Doubao 交的（背书包孩童）
  { file: 'GqD3MuXAH2JSL_pQ.webp', slug: 'sns_20260901170800', note: '小宝贝上小学啦' },
];

console.log('2026 年新诗配图入站：\n');
let ok = 0;
for (const m of MAP) {
  const src = path.join(SRC, m.file);
  if (!fs.existsSync(src)) {
    console.log(`  ✗ 缺 ${m.file} (${m.note})`);
    continue;
  }
  const dst = path.join(DST, m.slug + '.webp');
  fs.copyFileSync(src, dst);
  console.log(`  ✓ ${m.note.padEnd(16)} ${Math.round(fs.statSync(dst).size / 1024)}KB`);
  ok++;
}
console.log(`\n${ok} / ${MAP.length} 已入站`);
