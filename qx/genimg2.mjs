import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const AGNES = 'C:/Users/qingye/.dsh/skills/agnes-media/scripts/agnes.mjs';
const OUT = path.resolve('img');
fs.mkdirSync(OUT, { recursive: true });

const STYLE = '淡彩水墨画，宣纸米白底色，墨色浓淡相宜，单一朱红点缀，大面积留白，低对比度，静穆含蓄，无任何文字、印章、题跋、水印、英文字母，非照片质感，不出现人脸特写，9:16 竖幅构图，画面右侧约三分之一留出大片空白干净区域，左侧为景物主体';

const JOBS = [
  ['lijiang-changwan', '暮色中的漓江，薄雾里层叠的远山，嶙峋怪石倒映在静静江面，一叶小舟，船头立着一只鸬鹚，戴簑笠的老渔人背影，晚风轻起'],
  ['yuhou-lantian', '大雨初歇的夏日，湛蓝天空大朵柔和白云，明丽阳光斜照，近景几竿翠竹新绿，竹叶被清风拂起'],
  ['mumianhua', '岭南高大的木棉树耸入云天，红花谢尽后新芽萌发，枝干挺拔苍劲，几只莺燕掠过枝头'],
  ['xiwang-jinqiu', '秋日乡间丰收，金黄稻田连绵，果园里累累果实压弯枝条，远处农家小院与圆顶粮仓，暖阳铺地'],
  ['ren-zai-taxiang', '深秋的异乡老街，满地堆积的枯黄落叶，一盏孤零零的路灯，一个人提着小包远去的背影，远处城市高楼模糊轮廓'],
  ['chongyang-siqin', '重阳时节，近处残荷与几丛野菊同框，远处山峦层叠，登高处的石阶引向远方，斜阳把影子拉得很长'],
  ['hanlu', '寒露清晨，一树枫叶红得映住朝日，西风起，叶子纷纷离枝飘向远山，天边一抹淡霞'],
  ['dongzhi-23', '冬至清晨，薄雾笼罩的枯枝上停着一只半透明的蝶影，远山覆着薄霜，地平线透出一线暖光'],
  ['xianshi-aishushi', '午后窗下的小案，摊开的一本线装旧书与一方砚台，一盏小灯温着，窗外竹影摇在白墙上'],
  ['chongyang-xiangqiuguang', '重阳午后的暖光，几片落叶缓缓飘在空中，石阶旁一枝盛开的白菊，远山秋色层层加深'],
];

const ok = (f) => { try { return fs.statSync(f).size > 100_000; } catch { return false; } };

function runAgnes(prompt) {
  const args = [AGNES, 'image', '--prompt', prompt, '--size', '2K', '--ratio', '9:16', '--json'];
  return new Promise((resolve) => {
    const p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let so = '', se = '';
    p.stdout.on('data', d => so += d);
    p.stderr.on('data', d => se += d);
    p.on('close', (code) => {
      let json = null;
      const m = so.match(/\{[\s\S]*\}/);
      if (m) { try { json = JSON.parse(m[0]); } catch {} }
      resolve({ code, json, err: se.slice(0, 300), stdout: so });
    });
  });
}

const report = [];
for (const [slug, scene] of JOBS) {
  const file = path.join(OUT, slug + '.png');
  if (ok(file)) { console.log(`skip ${slug} (${fs.statSync(file).size} bytes)`); report.push({ slug, status: 'have' }); continue; }

  let done = false;
  for (let attempt = 1; attempt <= 6 && !done; attempt++) {
    const r = await runAgnes(`${scene}。${STYLE}`);
    if (r.code === 0 && r.json?.url) {
      try {
        const res = await fetch(r.json.url);
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 100_000) {
          fs.writeFileSync(file, buf);
          console.log(`OK   ${slug}  ${(buf.length / 1024).toFixed(0)}KB  attempt=${attempt}`);
          report.push({ slug, status: 'ok', bytes: buf.length, url: r.json.url });
          done = true;
        } else {
          console.log(`  ${slug} downloaded ${buf.length}B, retry`);
        }
      } catch (e) { console.log(`  ${slug} download err ${e.message}`); }
    } else {
      const lim = /429/.test(r.err) ? 'RATE_LIMIT' : 'ERR';
      console.log(`  ${slug} ${lim} attempt=${attempt}`);
      if (lim === 'RATE_LIMIT') await new Promise(r2 => setTimeout(r2, 22000));
      else await new Promise(r2 => setTimeout(r2, 5000));
    }
    if (!done) await new Promise(r2 => setTimeout(r2, 6000));
  }
  if (!done) report.push({ slug, status: 'FAILED' });
  await new Promise(r2 => setTimeout(r2, 4000));
}

fs.writeFileSync('img/report.json', JSON.stringify(report, null, 2), 'utf8');
console.log('\n=== SUMMARY ===');
for (const r of report) console.log(`${r.status.padEnd(7)} ${r.slug}`);
