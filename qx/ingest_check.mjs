import fs from 'node:fs';
import path from 'node:path';
import sharp from 'C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp/index.js';

const SRC = 'C:/Users/qingye/AppData/Local/Temp/dl2';
const DST = 'img';

// 图片ID → 诗的 slug（已按群消息内容核对）
const MAP = {
  // 第1首 大雪安康 —— 我自己之前交的，用 0IK2（雪山梅枝）
  '0IK2MowhiY3BlWSP': 'sns_20261207212500',
  // 第2首 南北大雪 —— WorkBuddy 交的（岭南暖阳+梅枝）
  'nukBnhVmZFniWqOa': 'sns_20261207065200',
  // 第3首 大雪 12.5 —— Doubao 交的（万里雪原）
  'D3ynwT_pEyV0AR9N': 'sns_20261205223000',
  // 第4首 人生有个好心态 —— Muse 交的（新楼旧屋晨光）
  'SXvg3wWsgurEY4AL': 'sns_20261129104000',
  // 第5首 小雪 —— 我自己交的（寒梅小雪）
  'x4NKHMpstKsYOPm-': 'sns_20261121230400',
  // 第6首 贺26年APEC峰会 —— OpenCode 终稿
  'Dffkuawa_placeholder': 'sns_20261119224500',
  // 第7首 国庆节怀英烈 —— WorkBuddy 交的（苍松红旗）
  'nz7kfpsy_placeholder': 'sns_20261002132500',
  // 第8首 小宝贝上小学啦 —— Doubao 交的（背书包孩童）
  '66s27mjr_placeholder': 'sns_20260901170800',
};

console.log('检查源文件:');
const files = fs.readdirSync(SRC).filter(f => f.endsWith('.webp') && !f.startsWith('contact'));
files.forEach(f => {
  const st = fs.statSync(path.join(SRC, f));
  console.log(`  ${f}  ${Math.round(st.size / 1024)}KB`);
});
