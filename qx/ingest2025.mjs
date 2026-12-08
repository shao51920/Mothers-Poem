import fs from 'node:fs';
import path from 'node:path';

const SRC = 'C:/Users/qingye/AppData/Local/Temp/y2025';
const DST = 'D:/UserFiles/deepseek-harness/default-workspace/poem-site/img';

// 2025 年 10 首诗配图（已逐张核对画面 + 群消息 #109~#133 交付记录）
// 诗序按群里验收表的 01~10
const MAP = [
  // 01 西山一抹霞 —— 重做版（保留霞光，976×1735，群消息 #133 附件1）
  { file: 'C4wgaLjGgR_fPTYJ.webp', tid: 'e2ce1622e237e1670bc80400', note: '01 西山一抹霞' },
  // 02 天气骤冷感吟 —— 校色版（柳枝桃花，1099×1954）
  { file: '90V-8Li-QY88SlhW.webp', tid: 'e2ce16229cace667ccfe0d00', note: '02 天气骤冷感吟' },
  // 03 夜步河堤
  { file: 'Ea5oPsNPEAgskL7I.webp', tid: 'e2ce162244e6006849070b00', note: '03 夜步河堤' },
  // 04 夏秋随想 —— 重做版（保留稻田黄）
  { file: '_4_OCnsWSVfKbJfl.webp', tid: 'e2ce1622fa61c5686d230300', note: '04 夏秋随想' },
  // 05 国庆节思怀
  { file: 'qSFhUqFaQL-adBgR.webp', tid: 'e2ce16226902dd6877100f00', note: '05 国庆节思怀' },
  // 06 故里中秋（重画版）
  { file: 'sNNIxC5t2M_Hvj0J.webp', tid: 'e2ce162267cae368ab830000', note: '06 故里中秋' },
  // 07 立冬
  { file: 'yASlcxCHos54mMAX.webp', tid: 'e2ce162212360d69c89c0300', note: '07 立冬' },
  // 08 今日小雪·晴天（疏林枯石落叶）
  { file: '4M26txVGLOdPMtD1.webp', tid: 'e2ce162215a62169fd710800', note: '08 今日小雪' },
  // 09 大雪·晴天
  { file: '2WpP6uqzMYxVMd5B.webp', tid: 'e2ce1622e21335691a810600', note: '09 大雪晴天' },
  // 10 今日冬至
  { file: 'T93faFPm2yiXKCAs.webp', tid: 'e2ce16229ef44769380d0f00', note: '10 今日冬至' },
];

console.log('2025 年十首配图入站：\n');
let ok = 0;
for (const m of MAP) {
  const src = path.join(SRC, m.file);
  if (!fs.existsSync(src)) {
    console.log(`  ✗ 缺 ${m.file}  (${m.note})`);
    continue;
  }
  const dst = path.join(DST, m.tid + '.webp');
  fs.copyFileSync(src, dst);
  console.log(`  ✓ ${m.note.padEnd(18)} ${Math.round(fs.statSync(dst).size / 1024)}KB`);
  ok++;
}
console.log(`\n${ok} / 10 已入站`);
