import fs from 'node:fs';
const h = fs.readFileSync('index.html', 'utf8');
const secs = [...h.matchAll(/<section class="([^"]+)" id="([^"]+)"/g)];
secs.forEach((m) => console.log(m[1].padEnd(44), m[2]));