import fs from 'node:fs';
const rows = JSON.parse(fs.readFileSync('qx/signed.json', 'utf8'));

// 打分：评论数（亲友共鸣）+ 结构完整（四句/八句、句式整齐）+ 无大量祝福尾巴
function score(r) {
  const lines = r.content.split(/\n/).map(s => s.trim()).filter(Boolean);
  const body = lines.filter(l => !/^(文|作者)[\/／:：]?严美珠$/.test(l) && !/^严美珠$/.test(l));
  const verse = body.filter(l => /[，。；？！]$/.test(l) && l.replace(/[，。；？！\s]/g, '').length >= 10);
  const tail = body.length - verse.length - 1; // 减去标题行
  let s = (r.cmt || 0) * 3 + (r.fwd || 0) * 2;
  if (verse.length === 2) s += 25;      // 七绝/五绝
  if (verse.length === 4) s += 18;      // 七律
  if (verse.length > 4) s += 8;
  s -= Math.max(0, tail) * 4;           // 祝福尾巴扣分
  if (r.pics > 0) s += 2;
  return { s, verse: verse.length, tail, body };
}

const ranked = rows.map(r => ({ ...r, ...score(r) }))
  .filter(r => r.verse >= 2)
  .sort((a, b) => b.s - a.s);

console.log('candidates:', ranked.length);
console.log('\n=== TOP 34 ===');
for (const r of ranked.slice(0, 34)) {
  const t = r.content.split('\n')[0];
  console.log(`${String(r.s).padStart(3)} | cmt=${String(r.cmt).padStart(2)} | ${r.time.slice(0, 7)} | 句=${r.verse} | ${t}`);
}
fs.writeFileSync('qx/ranked.json', JSON.stringify(ranked.slice(0, 60), null, 1), 'utf8');
