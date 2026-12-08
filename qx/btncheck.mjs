import fs from 'node:fs';
const p1 = fs.readFileSync('p/' + fs.readdirSync('p')[0], 'utf8');
// 找底栏按钮
const btns = [...p1.matchAll(/<button class="([^"]*)" data-action="([^"]+)"/g)].map(m => `action=${m[2]} class=${m[1]}`);
console.log('p/ 页底栏按钮:', JSON.stringify(btns));
console.log('含 ../mulu:', p1.includes('../mulu'), p1.includes('mulu'));
// 底栏段落
const bar = p1.match(/<div class="bottombar[\s\S]*?<\/div>\s*<\/div>/);
console.log('底栏 HTML:', bar ? bar[0].replace(/\s+/g, ' ').slice(0, 260) : '无');

const idx = fs.readFileSync('index.html', 'utf8');
const idxBtns = [...idx.matchAll(/<button class="([^"]*)" data-action="([^"]+)"/g)].map(m => `action=${m[2]} class=${m[1]}`);
console.log('\n首页底栏按钮:', JSON.stringify(idxBtns));