import fs from 'node:fs';
let b = fs.readFileSync('build.mjs', 'utf8');

const start = b.indexOf('function bottomBar');
const end = b.indexOf('function html', start);

const newFn = `function bottomBar({ withNav = false, prevHref = null, nextHref = null, prev = null, next = null, noShare = false, root = '', showIntro = false, showRandom = false, showFind = false, showMulu = true } = {}) {
  const pHref = prevHref !== null ? prevHref : (prev ? prev.slug + '.html' : null);
  const nHref = nextHref !== null ? nextHref : (next ? next.slug + '.html' : null);
  // 顺序：简介(左) → 随机赏诗 → 查找 → 上一首 → 下一首 → 目录(右)
  const items = [];
  if (showIntro) items.push('<button class="bbtn" data-action="intro">简介</button>');
  if (showRandom) items.push('<button class="bbtn" data-action="random">随机赏诗</button>');
  if (showFind) items.push('<button class="bbtn" data-action="find">查找</button>');
  if (withNav) {
    items.push(\`<a class="bbtn" href="\${pHref || 'javascript:void 0'}" \${pHref ? '' : 'aria-disabled="true" style="pointer-events:none;opacity:.35"'}>上一首</a>\`);
    items.push(\`<a class="bbtn" href="\${nHref || 'javascript:void 0'}" \${nHref ? '' : 'aria-disabled="true" style="pointer-events:none;opacity:.35"'}>下一首</a>\`);
  }
  if (showMulu) items.push(\`<a class="bbtn" href="\${root}mulu.html">目录</a>\`);
  const shareBtns = noShare ? '' : \`
      <button class="btn primary" data-action="share">分享</button>
      <button class="btn primary" data-action="poster">保存</button>\`;
  return \`
  <div class="home-actions">
    <button class="btn music-btn" data-action="music"><i class="music-ico">♪</i></button>
    \${shareBtns}
  </div>
  <nav class="bottombar-nav">\${items.join('')}</nav>\`;
}

`;

b = b.slice(0, start) + newFn + b.slice(end);

// 各页调用：单页不要简介；目录页不要目录
b = b.replace('bottom: bottomBar({ showIntro: true, showRandom: true }),', 'bottom: bottomBar({ showIntro: true, showRandom: true }),');   // 首页不变
b = b.replace('bottom: bottomBar({ withNav: false, showIntro: true }),', 'bottom: bottomBar({ withNav: false, showIntro: false }),'); // 精选页去简介
b = b.replace('bottom: bottomBar({ noShare: true, showIntro: true, showFind: true }),', 'bottom: bottomBar({ noShare: true, showIntro: true, showFind: true, showMulu: false }),'); // 目录页去目录

fs.writeFileSync('build.mjs', b, 'utf8');
console.log('order: intro->random->find->nav->mulu');
console.log('featured no intro:', b.includes('withNav: false, showIntro: false'));
console.log('mulu no mulu:', b.includes('showMulu: false'));