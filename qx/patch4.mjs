import fs from 'node:fs';
let b = fs.readFileSync('build.mjs', 'utf8');

// ---------- 1. topbar：彻底去掉右上角目录按钮 ----------
const topStart = b.indexOf('const topbar =');
const topEnd = b.indexOf('\n\n', b.indexOf('</div>`;', topStart));
const newTop = `const topbar = (root = '', { withSearch = false } = {}) => \`
  <div class="topbar">
    <a class="brand" href="\${root}index.html">\${ESC(cfg.title)}</a>
    \${withSearch ? \`<span class="top-right"><button class="search-btn-inbar" data-search aria-label="搜索诗"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><line x1="16" y1="16" x2="21" y2="21"/></svg></button></span>\` : ''}
  </div>\`;`;
b = b.slice(0, topStart) + newTop + b.slice(topEnd);

// ---------- 2. bottomBar：一行等宽按钮 ----------
const bbStart = b.indexOf('function bottomBar');
const bbEnd = b.indexOf('function html', bbStart);
const newBB = `function bottomBar({ withNav = false, prevHref = null, nextHref = null, prev = null, next = null, noShare = false, root = '', showIntro = false, showRandom = false, showFind = false } = {}) {
  const pHref = prevHref !== null ? prevHref : (prev ? prev.slug + '.html' : null);
  const nHref = nextHref !== null ? nextHref : (next ? next.slug + '.html' : null);
  const items = [];
  items.push(\`<a class="bbtn" href="\${root}mulu.html">目录</a>\`);
  if (showRandom) items.push('<button class="bbtn" data-action="random">随机赏诗</button>');
  if (showFind) items.push('<button class="bbtn" data-action="find">查找</button>');
  if (withNav) {
    items.push(\`<a class="bbtn" href="\${pHref || 'javascript:void 0'}" \${pHref ? '' : 'aria-disabled="true" style="pointer-events:none;opacity:.35"'}>上一首</a>\`);
    items.push(\`<a class="bbtn" href="\${nHref || 'javascript:void 0'}" \${nHref ? '' : 'aria-disabled="true" style="pointer-events:none;opacity:.35"'}>下一首</a>\`);
  }
  if (showIntro) items.push('<button class="bbtn" data-action="intro">简介</button>');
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
b = b.slice(0, bbStart) + newBB + b.slice(bbEnd);

fs.writeFileSync('build.mjs', b, 'utf8');
console.log('topbar ok:', !b.includes('mulu-link'));
console.log('bottombar-nav:', b.includes('bottombar-nav'));
console.log('bbtn count:', (b.match(/bbtn/g) || []).length);