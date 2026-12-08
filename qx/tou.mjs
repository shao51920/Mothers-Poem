import fs from 'node:fs';
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));

// 找出明显的藏头诗（正文行首字不同但被剥了标记的）
const samples = [];
for (const p of all) {
  const lines = p.lines || [];
  if (lines.length >= 4) {
    const firsts = lines.map(l => l[0]);
    const uniq = new Set(firsts);
    // 藏头诗通常首字构成词语
    const joined = firsts.join('');
    if (joined.length >= 4 && ["祝福","快乐","中秋","春节","新年","健康","平安","快马","愉快"].some(w => joined.includes(w))) {
      samples.push({ date: p.date, title: p.title, firsts, joined, body: p.body.slice(0, 80) });
    }
  }
}
console.log('疑似藏头:', samples.length);
samples.slice(0, 15).forEach(s => console.log(`[${s.date}] ${s.joined} | ${s.body.replace(/\n/g, ' / ')}`));

// 抽查诗行是否带标点（原说说里"中】年越觉越重情"变成了"中年越觉越重情"）
console.log('\n=== 原说说里对应这条的原始格式 ===');
const raw = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;
const t = raw.find(x => x.tid === 'e2ce16222acc3952e3d70900');
if (t) console.log(t.content.slice(0, 300));