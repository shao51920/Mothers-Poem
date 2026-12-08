import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');

const start = a.indexOf('/* ---------- 目录页搜索 ---------- */');
// 找到这个 IIFE 的结尾：从 start 往后找 "\n})();\n"
const closeIdx = a.indexOf('})();', start);
const end = closeIdx + 5;
if (start < 0 || closeIdx < 0) { console.log('bounds fail'); process.exit(1); }

const block = `/* ---------- 查找层：搜索 + 分类 ---------- */
(() => {
  const ROOT = document.body.dataset.root || '';
  let layer = null, input = null, listEl = null, catsEl = null;
  let index = null, activeCat = '';

  const CATS = [
    { key: 'year2026', label: '2026年', test: p => p.year === 2026 },
    { key: 'jieqi', label: '节气', test: p => /立春|雨水|惊蛰|春分|清明|谷雨|立夏|小满|芒种|夏至|小暑|大暑|立秋|处暑|白露|秋分|寒露|霜降|立冬|小雪|大雪|冬至|小寒|大寒/.test(p.title || '') },
    { key: 'nianjie', label: '年节', test: p => /元旦|春节|新年|除夕|元宵|端午|七夕|中秋|重阳|国庆|六一|母亲节|父亲节/.test(p.title || '') },
    { key: 'siqin', label: '思亲', test: p => /思亲|思念|怀念|忆|想念|故里|他乡|乡愁|母亲|父亲/.test(p.title || '') },
    { key: 'yongwu', label: '咏物', test: p => /花|草|树|木|茶|竹|梅|菊|兰|荷|雨|雪|风|月|云|山|水/.test(p.title || '') },
    { key: 'cangtou', label: '藏头诗', test: p => /藏头/.test(p.title || '') },
  ];

  const loadIndex = () => fetch(ROOT + 'assets/search-index.json')
    .then(r => r.json()).then(d => { index = d; }).catch(() => {});

  const hrefOf = (h) => ROOT + (h.featured ? h.slug + '.html' : 'p/' + h.slug + '.html');

  function renderList(items, emptyMsg) {
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.innerHTML = '<div class="search-empty">' + (emptyMsg || '没有找到，换个词试试') + '</div>';
      return;
    }
    for (const h of items.slice(0, 80)) {
      const el = document.createElement('a');
      el.className = 'search-item';
      el.href = hrefOf(h);
      el.innerHTML = '<span class="si-title">' + h.title + '</span>' +
        '<span class="si-first">' + (h.firstLine || '') + '</span>' +
        '<span class="si-date">' + (h.date || '') + '</span>';
      listEl.appendChild(el);
    }
  }

  function render(q) {
    const t = (q || '').trim();
    if (!index) { listEl.innerHTML = '<div class="search-empty">载入中…</div>'; return; }
    if (activeCat) {
      const c = CATS.find(x => x.key === activeCat);
      renderList(index.filter(p => c ? c.test(p) : true), '这个分类下暂时没有诗');
      return;
    }
    if (!t) { listEl.innerHTML = '<div class="search-empty">输入诗名或诗句查找，或点上面的分类</div>'; return; }
    renderList(index.filter(p =>
      (p.title || '').includes(t) || (p.firstLine || '').includes(t) || (p.body || '').includes(t)
    ));
  }

  function ensureLayer() {
    if (layer) return layer;
    layer = document.createElement('div');
    layer.className = 'search-layer';
    layer.innerHTML = '<div class="search-head">' +
      '<input type="search" placeholder="搜诗名或诗句…" autocomplete="off">' +
      '<button class="search-close">关闭</button></div>' +
      '<div class="search-cats"></div>' +
      '<div class="search-list"></div>';
    document.body.appendChild(layer);
    input = layer.querySelector('input');
    listEl = layer.querySelector('.search-list');
    catsEl = layer.querySelector('.search-cats');

    const allBtn = document.createElement('button');
    allBtn.className = 'cat-chip on';
    allBtn.textContent = '全部';
    allBtn.dataset.cat = '';
    catsEl.appendChild(allBtn);
    for (const c of CATS) {
      const b = document.createElement('button');
      b.className = 'cat-chip';
      b.textContent = c.label;
      b.dataset.cat = c.key;
      catsEl.appendChild(b);
    }
    catsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-chip');
      if (!btn) return;
      activeCat = btn.dataset.cat || '';
      [...catsEl.children].forEach(x => x.classList.toggle('on', x === btn));
      input.value = '';
      render('');
    });

    let deb;
    input.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => {
        activeCat = '';
        [...catsEl.children].forEach((x, i) => x.classList.toggle('on', i === 0));
        render(input.value);
      }, 150);
    });
    layer.querySelector('.search-close').addEventListener('click', () => layer.classList.remove('open'));
    layer.addEventListener('click', (e) => { if (e.target === layer) layer.classList.remove('open'); });
    return layer;
  }

  function openFind() {
    ensureLayer();
    layer.classList.add('open');
    setTimeout(() => input && input.focus(), 60);
    if (!index) loadIndex().then(() => render(''));
    else render('');
  }

  // 暴露给外部（查找按钮）
  window.__openFind = openFind;
  // 兼容：顶栏搜索图标若存在也可触发
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="find"], [data-search]')) {
      e.preventDefault();
      openFind();
    }
  });
})();
`;

a = a.slice(0, start) + block + a.slice(end);
fs.writeFileSync('assets/app.js', a, 'utf8');
console.log('search block replaced');
console.log('has cats:', a.includes('search-cats'));
console.log('year wheel kept:', a.includes('年份轮盘'));
console.log('intro modal kept:', a.includes('简介弹窗'));
console.log('swipe kept:', a.includes('上下滑动切换'));