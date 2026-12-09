/*
 * 今日推荐 —— 前端按天轮换（数据驱动，避免首页被模板撑大）
 *
 * 构建时只把「每首诗的少量数据」写成 JSON 放进首页（约 20KB），
 * 由本脚本在浏览器里拼出诗块。相比把 90 个完整模板塞进 HTML（约 146KB），
 * 体积小一个数量级，且换日自动换诗、不用重新构建。
 *
 * 候选池 = 全站所有带图的诗（构建期由 build.mjs 写入 window.__TODAY_POOL__）。
 */
(() => {
  const mount = document.querySelector('.today-mount');
  const pool = window.__TODAY_POOL__;
  if (!mount || !Array.isArray(pool) || !pool.length) return;

  // 本地时区的「年内第几天」，跨年不会错位
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((now - start) / 86400000) + 1;
  const idx = ((dayOfYear - 1) % pool.length + pool.length) % pool.length;
  const p = pool[idx];

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const linesJson = esc(JSON.stringify(p.l));

  const colHtml = p.l.map((c, i) => `<p class="col" style="--i:${i + 1}">${esc(c).replace(/\*([^*]+)\*/g, '<b>$1</b>')}</p>`).join('\n        ');

  const srcset = `assets/img/${p.i}-800.webp 800w, assets/img/${p.i}-1200.webp 1200w`;
  const dimAttr = p.w ? ` width="${p.w}" height="${p.h}"` : '';

  const section = document.createElement('section');
  section.className = 'poem v-' + (p.v || 'right') + (p.c ? ' ' + p.c.split(' ').join(' ') : '');
  section.id = p.s;
  section.dataset.index = '0';
  section.dataset.total = '1';
  section.dataset.slug = p.s;
  section.dataset.page = p.p;
  section.dataset.title = p.t;
  section.dataset.date = p.d;
  section.dataset.lines = JSON.stringify(p.l);
  section.dataset.todayIndex = String(idx);
  section.dataset.todayDay = String(dayOfYear);

  section.innerHTML = `
      <div class="bg"><picture><source media="(max-width: 1024px)" srcset="assets/img/${esc(p.i)}-800.webp" sizes="100vw" type="image/webp"><img src="assets/img/${esc(p.i)}-1200.webp" srcset="${esc(srcset)}" sizes="(min-width: 1025px) 100vw"${dimAttr}
        alt="${esc(p.t)} — 据诗意生成的 AI 水墨插画" fetchpriority="high" decoding="async"></picture></div>
      <div class="veil"></div>
      <div class="verse">
        <h1 class="title" style="--i:0">${esc(p.t)}</h1>
        ${colHtml}
        <div class="siggroup" style="--i:${p.l.length + 1}">
          <span class="sig">${esc(p.a)}</span>
          <span class="seal"><img src="assets/img/seal.png" alt="严美珠印" width="256" height="256"></span>
        </div>
      </div>
      <div class="footnote">${esc(p.f)}</div>
    `;

  mount.textContent = '';
  mount.appendChild(section);

  // 首页的社交分享卡跟着换
  const setMeta = (sel, val) => { const m = document.querySelector(sel); if (m && val) m.setAttribute('content', val); };
  setMeta('meta[property="og:image"]', p.o);
  setMeta('meta[name="twitter:image"]', p.o);

  // 让竖排自适应重新算一次（app.js 的 fitAll 已在 load 时跑过）
  const v = section.querySelector('.verse');
  if (v) {
    v.style.transform = '';
    const kids = [...v.children].filter((k) => k.getBoundingClientRect().width > 0);
    if (kids.length >= 2) {
      const rects = kids.map((k) => k.getBoundingClientRect());
      const w = Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left));
      const avail = Math.min(window.innerWidth, document.documentElement.clientWidth) - 8;
      if (w > avail + 1) {
        v.style.transformOrigin = 'top center';
        v.style.transform = `scale(${Math.max(0.6, avail / w)})`;
      }
    }
  }
})();
