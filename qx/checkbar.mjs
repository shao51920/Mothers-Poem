import fs from 'node:fs';
const m = fs.readFileSync('mulu.html', 'utf8');
console.log('含 share:', m.includes('data-action="share"'));
console.log('含 poster:', m.includes('data-action="poster"'));
console.log('含 music:', m.includes('data-action="music"'));
// 底栏完整片段
const bar = m.match(/<div class="bottombar[\s\S]*?<\/div>\s*<\/div>/);
if (bar) console.log('底栏:', bar[0].replace(/\s+/g, ' ').slice(0, 300));