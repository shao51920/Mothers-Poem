import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8'));
const list = data.msglist;
console.log('total entries:', list.length);

const clean = (s) => (s || '')
  .replace(/\[em\]e\d+\[\/em\]/g, '')
  .replace(/\[img\][\s\S]*?\[\/img\]/g, '')
  .replace(/<[^>]+>/g, '')
  .replace(/\u00a0/g, ' ')
  .trim();

const signed = list.filter(x => /严美珠/.test(clean(x.content)) || (x.conlist || []).some(c => /严美珠/.test(clean(c.con))));
console.log('signed 严美珠:', signed.length);

const byYear = {};
for (const x of signed) {
  const y = new Date(x.created_time * 1000).getFullYear();
  byYear[y] = (byYear[y] || 0) + 1;
}
console.log('by year:', JSON.stringify(byYear));

const rows = signed.map(x => {
  const c = clean(x.content);
  const lines = c.split(/\n/).map(s => s.trim()).filter(Boolean);
  return {
    tid: x.tid, time: x.createTime, ts: x.created_time,
    cmt: x.cmtnum, fwd: x.fwdnum, likes: (x.likes || []).length,
    pics: (x.pic || []).length,
    nlines: lines.length,
    clen: c.replace(/\s/g, '').length,
    title: lines[0],
    content: c,
  };
}).sort((a, b) => b.ts - a.ts);

fs.writeFileSync('qx/signed.json', JSON.stringify(rows, null, 1), 'utf8');
console.log('\n=== latest 8 signed ===');
for (const r of rows.slice(0, 8)) console.log(`[${r.time}] cmt=${r.cmt} pics=${r.pics} lines=${r.nlines}\n${r.content}\n---`);
