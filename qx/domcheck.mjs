import fs from 'node:fs';
const h = fs.readFileSync('mulu.html', 'utf8');
const i = h.indexOf('mulu-wheel');
console.log('wheel 附近:', h.slice(i - 80, i + 300).replace(/\s+/g, ' '));
console.log('panel 数:', (h.match(/class="mulu-panel"/g) || []).length);
const j = h.indexOf('mulu-panel');
console.log('首个 panel:', h.slice(j - 40, j + 420).replace(/\s+/g, ' '));