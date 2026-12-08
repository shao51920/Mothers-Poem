import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

const slugs = [
  ['lijiang-changwan', '漓江唱晚'],
  ['yuhou-lantian', '雨后蓝天'],
  ['mumianhua', '木棉花落叶茂盛'],
  ['xiwang-jinqiu', '喜望金秋'],
  ['ren-zai-taxiang', '人在他乡'],
  ['chongyang-siqin', '重阳节思亲'],
  ['hanlu', '寒露'],
  ['dongzhi-23', '23冬至'],
  ['xianshi-aishushi', '闲时爱书诗'],
  ['chongyang-xiangqiuguang', '重阳享秋光'],
];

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

for (const [slug, title] of slugs) {
  const f = `img/${slug}.png`;
  const { width: W, height: H } = await sharp(f).metadata();
  const rows = [];
  for (const [ri, rn] of ['上', '中', '下'].entries()) {
    const line = [];
    for (const [ci, cn] of ['左', '中', '右'].entries()) {
      const s = await zoneStats(f, W, H, ci, ri);
      line.push(`${cn}${rn}:${String(s.mean).padStart(3)}/${String(s.sd).padStart(3)}`);
      rows.push({ zone: cn + rn, ...s });
    }
    console.log(`${title.padEnd(12)} ${line.join('  ')}`);
  }
  const clean = [...rows].sort((a, b) => (b.mean - b.sd) - (a.mean - a.sd)).slice(0, 2);
  const busy = [...rows].sort((a, b) => (a.mean - a.sd) - (b.mean - b.sd)).slice(0, 2);
  console.log(`   → 最干净: ${clean.map(z => z.zone).join(' ')}   最重: ${busy.map(z => z.zone).join(' ')}\n`);
}
