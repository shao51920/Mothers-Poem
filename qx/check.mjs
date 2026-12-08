import fs from 'node:fs';
const h = fs.readFileSync('index.html', 'utf8');
const cols = [...h.matchAll(/<p class="col"[^>]*>([^<]*)<\/p>/g)].slice(0, 8).map(m => m[1]);
console.log('cols:', JSON.stringify(cols, null, 0));
const attr = h.match(/data-lines="([^"]+)"/);
console.log('lines attr:', attr ? attr[1].slice(0, 160) : 'NONE');
console.log('has 。:', h.includes('。'));
const t = h.match(/<h[12] class="title"[^>]*>([^<]*)</);
console.log('title:', t && t[1]);
