import fs from 'node:fs';
const m = fs.readFileSync('mulu.html', 'utf8');
// 2013 行前 6 个条目的完整 HTML
const row2013 = m.match(/<div class="mulu-row" id="yr-2013">([\s\S]*?)<\/div>\s*<div class="mulu-row"/);
if (row2013) {
  const items = [...row2013[1].matchAll(/<a class="mulu-item" href="([^"]+)">\s*<span class="mulu-title">([^<]+)<\/span>\s*<span class="mulu-date">([^<]+)<\/span>/g)];
  items.forEach(it => console.log(`${it[2].padEnd(16)} date=[${it[3]}] link=${it[1].slice(0, 40)}`));
}