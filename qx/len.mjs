import fs from 'node:fs';

const h = fs.readFileSync('index.html', 'utf8');
const kids = [...h.matchAll(/<section class="poem"[^>]*data-title="([^"]*)"[\s\S]*?data-lines="([^"]+)"/g)]
  .map(m => ({ t: m[1], lines: JSON.parse(m[2].replace(/&quot;/g, '"')) }));
for (const k of kids.slice(0, 10)) {
  console.log(`${k.t.padEnd(12)} ${k.lines.map(l => l.length).join(',')}   ${k.lines.join('')}`);
}
