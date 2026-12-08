import fs from 'node:fs';
import path from 'node:path';

const SLUGS = [
  'lijiang-changwan', 'yuhou-lantian', 'mumianhua', 'xiwang-jinqiu', 'ren-zai-taxiang',
  'chongyang-siqin', 'hanlu', 'dongzhi-23', 'xianshi-aishushi', 'chongyang-xiangqiuguang',
];

const dir = 'agnes-out';
const files = fs.readdirSync(dir)
  .filter(f => f.endsWith('.png'))
  .map(f => ({ f, p: path.join(dir, f), t: fs.statSync(path.join(dir, f)).mtimeMs }))
  .sort((a, b) => a.t - b.t);

console.log('found', files.length, 'png');
if (files.length < SLUGS.length) throw new Error('not enough images');

fs.mkdirSync('img', { recursive: true });
// 清掉上一版把 --out 当目录建出来的 <slug>.png/ 目录
for (const f of fs.readdirSync('img')) {
  const p = path.join('img', f);
  const st = fs.statSync(p);
  if (st.isDirectory()) { fs.rmSync(p, { recursive: true, force: true }); console.log('rmdir', p); }
  else if (st.size < 20000) fs.unlinkSync(p);
}

SLUGS.forEach((slug, i) => {
  const src = files[i].p;
  const dst = path.join('img', slug + '.png');
  fs.copyFileSync(src, dst);
  const kb = (fs.statSync(dst).size / 1024).toFixed(0);
  console.log(`${i + 1}. ${slug.padEnd(28)} <- ${files[i].f}  ${kb}KB`);
});
console.log('done');
