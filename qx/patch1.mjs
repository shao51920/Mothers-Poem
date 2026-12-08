import fs from 'node:fs';
let b = fs.readFileSync('build.mjs', 'utf8');

const start = b.indexOf('function bottomBar');
const marker = b.indexOf('  </div>`;\n}', b.indexOf('</div>`;', start));
const end = marker + '  </div>`;\n}'.length;
const oldFn = b.slice(start, end);

const newFn = `/* 顶部右上角悬浮：音乐 / 分享 / 保存（首页与单页共用） */
function topActions(noShare = false) {
  const shareBtns = noShare ? '' : \`
    <button class="btn primary" data-action="share">分享</button>
    <button class="btn primary" data-action="poster">保存</button>\`;
  return \`
  <div class="home-actions">
    <button class="btn music-btn" data-action="music"><i class="music-ico">♪</i></button>
    \${shareBtns}
  </div>\`;
}

/* 单页/目录页底部：左目录 · 中上一首下一首 · 右简介 */
function bottomBar({ withNav = false, prevHref = null, nextHref = null, prev = null, next = null, noShare = false, root = '', showIntro = false, showRandom = false } = {}) {
  const pHref = prevHref !== null ? prevHref : (prev ? prev.slug + '.html' : null);
  const nHref = nextHref !== null ? nextHref : (next ? next.slug + '.html' : null);
  const nav = withNav ? \`
    <div class="nav-mid">
      <a class="btn nav" href="\${pHref || 'javascript:void 0'}" \${pHref ? '' : 'aria-disabled="true" style="pointer-events:none; opacity:.3"'}>上一首</a>
      <a class="btn nav" href="\${nHref || 'javascript:void 0'}" \${nHref ? '' : 'aria-disabled="true" style="pointer-events:none; opacity:.3"'}>下一首</a>
    </div>\` : '';
  const randomBtn = showRandom ? '<button class="home-random" data-action="random">随机赏诗</button>' : '';
  const introBtn = showIntro ? '<button class="home-intro" data-action="intro">简介</button>' : '';
  return \`
  \${topActions(noShare)}
  <a class="home-mulu" href="\${root}mulu.html">目录</a>
  \${randomBtn}
  \${introBtn}
  \${nav}\`;
}`;

b = b.slice(0, start) + newFn + b.slice(end);
fs.writeFileSync('build.mjs', b, 'utf8');
console.log('bottomBar replaced');
console.log('--- new fn ---');
console.log(newFn.slice(0, 200));