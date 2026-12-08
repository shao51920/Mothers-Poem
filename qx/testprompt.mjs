import { spawn } from 'node:child_process';
import fs from 'node:fs';

const AGNES = 'C:/Users/qingye/.dsh/skills/agnes-media/scripts/agnes.mjs';
const TESTS = [
  ['t1', '水墨画：秋天金黄的稻田和果园，远处一间农家小屋和粮仓，暖阳，宣纸底色，留白，无文字'],
  ['t2', '水墨画：一棵高大的木棉树，枝条上刚冒出新芽，淡墨枝干，宣纸底色，留白，无文字'],
  ['t3', '水墨画：窗边的旧书桌，一本摊开的线装书、一方砚台、一盏小灯，宣纸底色，留白，无文字'],
];

function run(prompt) {
  return new Promise(res => {
    const p = spawn(process.execPath, [AGNES, 'image', '--prompt', prompt, '--size', '2K', '--ratio', '9:16', '--json'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let so = '', se = '';
    p.stdout.on('data', d => so += d);
    p.stderr.on('data', d => se += d);
    p.on('close', code => {
      let j = null; const m = so.match(/\{[\s\S]*\}/); if (m) try { j = JSON.parse(m[0]); } catch {}
      res({ code, j, se: se.slice(0, 200), so: so.slice(0, 200) });
    });
  });
}

fs.mkdirSync('qx/test', { recursive: true });
for (const [name, prompt] of TESTS) {
  let r, tries = 0;
  while (tries++ < 4) {
    r = await run(prompt);
    if (r.code === 0 && r.j?.file) break;
    console.log(`  ${name} retry (${r.se.slice(0, 60)})`);
    await new Promise(x => setTimeout(x, 26000));
  }
  if (r?.j?.file && fs.existsSync(r.j.file)) {
    fs.copyFileSync(r.j.file, `qx/test/${name}.png`);
    console.log(`OK ${name} ${(fs.statSync(r.j.file).size / 1024).toFixed(0)}KB`);
  } else console.log(`FAIL ${name}`);
  await new Promise(x => setTimeout(x, 9000));
}
