import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const AGNES = 'C:/Users/qingye/.dsh/skills/agnes-media/scripts/agnes.mjs';

// 已经合格的直接复用
fs.copyFileSync('qx/test/t1.png', 'img/xiwang-jinqiu.png');
fs.copyFileSync('qx/test/t3.png', 'img/xianshi-aishushi.png');
console.log('reuse t1 -> xiwang-jinqiu, t3 -> xianshi-aishushi');

const TAIL = '宣纸底色，淡墨为主，大面积留白，无文字无印章，竖幅';
const JOBS = [
  ['yuhou-lantian', '水墨画：雨后放晴，近处几竿翠竹被风吹起，天空飘着大朵白云，远处淡青山影'],
  ['mumianhua', '水墨画：一棵高大的木棉树，粗壮枝干向上伸展，枝头刚冒出嫩芽和几片小叶，树下空地'],
  ['ren-zai-taxiang', '水墨画：深秋异乡的小街，地上堆满黄色落叶，一盏孤零零的路灯，一个人提着包远去的背影，远处模糊的高楼'],
  ['chongyang-siqin', '水墨画：重阳登高，山坡上一丛野菊，一条上山的石阶，远处层叠山峦和淡红晚霞'],
  ['hanlu', '水墨画：清晨一树枫叶红透，映着初升的太阳，几片叶子正飘落，远山淡影'],
  ['dongzhi-23', '水墨画：冬至清晨，光秃的枝头上停着一只蝴蝶，山野覆着薄霜，天边一线暖光'],
  ['chongyang-xiangqiuguang', '水墨画：秋日午后的石阶旁，一枝盛开的白菊，几片落叶在风中飘，远山秋色层叠'],
];

function run(prompt) {
  return new Promise(res => {
    const p = spawn(process.execPath, [AGNES, 'image', '--prompt', prompt, '--size', '2K', '--ratio', '9:16', '--json'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let so = '', se = '';
    p.stdout.on('data', d => so += d);
    p.stderr.on('data', d => se += d);
    p.on('close', code => {
      let j = null; const m = so.match(/\{[\s\S]*\}/); if (m) try { j = JSON.parse(m[0]); } catch {}
      res({ code, j, se: se.slice(0, 160) });
    });
  });
}

for (const [slug, body] of JOBS) {
  const prompt = `${body}，${TAIL}`;
  let ok = false;
  for (let t = 0; t < 5 && !ok; t++) {
    const r = await run(prompt);
    if (r.code === 0 && r.j?.file && fs.existsSync(r.j.file) && fs.statSync(r.j.file).size > 100000) {
      fs.copyFileSync(r.j.file, path.join('img', slug + '.png'));
      console.log(`OK   ${slug}  ${(fs.statSync(r.j.file).size / 1024).toFixed(0)}KB  try=${t + 1}`);
      ok = true;
    } else {
      console.log(`  ${slug} retry ${t + 1}: ${r.se.slice(0, 70)}`);
      await new Promise(x => setTimeout(x, 26000));
    }
  }
  if (!ok) console.log(`FAIL ${slug}`);
  await new Promise(x => setTimeout(x, 9500));
}
console.log('done');
