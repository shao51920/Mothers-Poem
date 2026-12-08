import fs from 'node:fs';

console.log('=== 1. 标题改「美珠诗集」===', fs.readFileSync('index.html', 'utf8').includes('美珠诗集') && !fs.readFileSync('index.html', 'utf8').includes('美珠诗钞') ? '✅' : '❌');
const idx = fs.readFileSync('index.html', 'utf8');

console.log('=== 2. 底部序号已去 ===', !idx.includes('<span class="counter">') && !idx.includes('壹 /') ? '✅' : '❌ 还有');
console.log('=== 3. 保存按钮 primary（同分享色）===');
const p1 = fs.readFileSync('p/' + fs.readdirSync('p')[0], 'utf8');
const pSave = p1.match(/data-action="poster"[^>]*class="([^"]+)"/);
console.log('  p/页 保存按钮 class:', pSave ? pSave[1] : '未找到');
const idxSave = idx.match(/data-action="poster"[^>]*class="([^"]+)"/);
console.log('  首页 保存按钮 class:', idxSave ? idxSave[1] : '未找到');

console.log('=== 4. p/ 页目录按钮已去 ===', !p1.includes('../mulu.html') && !p1.includes('showMulu') ? '✅' : '❌ 还有');

const mulu = fs.readFileSync('mulu.html', 'utf8');
console.log('=== 5. mulu 标题：美珠诗集 + 全435首 ===', mulu.includes('美珠诗集') && mulu.includes('全435首') ? '✅' : '❌');
console.log('=== 6. 搜索按钮在 topbar 内（目录右边）===');
const searchPos = mulu.match(/<span class="top-right">([\s\S]*?)<\/span>/);
console.log('  top-right 内容:', searchPos ? searchPos[1].replace(/\s+/g, ' ').trim() : '无');
console.log('  独立 search-btn 还在吗:', mulu.includes('<button class="search-btn"') ? '❌ 还在' : '✅ 已移除');

console.log('=== 7. 首页介绍词 ===');
console.log('  含"一共 435 首":', idx.includes('一共 435 首') ? '✅' : '❌');
console.log('  不含"说说里":', !idx.includes('说说里') ? '✅' : '❌');
console.log('  含 intro-head:', idx.includes('intro-head') ? '✅' : '❌');
console.log('  不含"她这些年":', !idx.includes('她这些年') ? '✅' : '❌');

console.log('=== 8. 首页每首诗向下箭头 ===');
const hints = (idx.match(/scroll-hint/g) || []).length;
console.log('  scroll-hint 数量（应9个，最后1首无）:', hints);

console.log('=== 9. intro-note absolute（滚动被顶走）===');
const css = fs.readFileSync('assets/style.css', 'utf8');
console.log('  .intro-note position:absolute:', /\.intro-note\{[^}]*position:absolute/.test(css) ? '✅' : '❌');

console.log('=== 10. mulu heading 字体加大 ===');
console.log('  font-size clamp(26px:', /\.mulu-heading\{[^}]*clamp\(26px/.test(css) ? '✅' : '❌');