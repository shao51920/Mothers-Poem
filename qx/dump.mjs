import fs from 'node:fs';
const rows = JSON.parse(fs.readFileSync('qx/ranked.json', 'utf8'));
rows.slice(0, 45).forEach((r, i) => {
  console.log(`\n### ${i + 1}. [${r.time}] cmt=${r.cmt} fwd=${r.fwd} pics=${r.pics} score=${r.s} tid=${r.tid}`);
  console.log(r.content);
});
