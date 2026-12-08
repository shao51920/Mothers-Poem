import fs from 'node:fs';
const h = fs.readFileSync('mulu.html', 'utf8');
// 检查生成时 .mulu-verse 是否有 height 内联或用 class
const i = h.indexOf('mulu-verse');
console.log(h.slice(i - 100, i + 200).replace(/\s+/g, ' '));
// 检查 css 里 .mulu-verse 定义
const css = fs.readFileSync('assets/style.css', 'utf8');
const j = css.indexOf('.mulu-verse{');
console.log('--- CSS .mulu-verse ---');
console.log(css.slice(j, j + 320));
const k = css.indexOf('.mulu-stage{');
console.log('--- CSS .mulu-stage ---');
console.log(css.slice(k, k + 260));