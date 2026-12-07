/* 美珠诗钞 — 交互：进场、分享到微信、生成分享卡 */
(() => {
  const UA = navigator.userAgent;
  const isWeChat = /MicroMessenger/i.test(UA);
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(UA);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- 进场 ---------- */
  const sections = $$('.poem');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting && e.intersectionRatio > 0.42) {
          e.target.classList.remove('in');
          void e.target.offsetWidth;      // 重排，让动画可重播
          e.target.classList.add('in');
          setCounter(e.target);
        }
      }
    }, { threshold: [0.42, 0.62] });
    sections.forEach(s => io.observe(s));
  } else {
    sections.forEach(s => s.classList.add('in'));
  }

  /* ---------- 计数器 ---------- */
  const NUM = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
  const counter = $('.counter');
  function setCounter(el) {
    if (!counter) return;
    const i = Number(el.dataset.index || 0) + 1;
    const n = Number(el.dataset.total || sections.length);
    counter.textContent = `${NUM[i] || i} / ${NUM[n] || n}`;
  }

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
  }

  /* ---------- 当前诗 ---------- */
  function currentPoem() {
    const list = sections;
    if (list.length === 1) return list[0];
    const mid = window.innerHeight * 0.5;
    let best = list[0], bestD = Infinity;
    for (const s of list) {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  /* ---------- 分享 ---------- */
  const SITE = (document.body.dataset.site || '').replace(/\/$/, '');
  const siteReady = SITE && !/YOUR-USER/.test(SITE);
  const baseUrl = () => siteReady ? SITE + '/' : location.origin + location.pathname.replace(/[^/]*$/, '');
  const shareUrl = (el) => {
    const slug = el && el.dataset.slug;
    return slug ? `${baseUrl()}${slug}.html` : location.href;
  };
  const shareTitle = (el) => {
    const t = el?.dataset.title || document.title;
    return `${t} · 严美珠`;
  };
  const shareText = (el) => {
    const lines = JSON.parse(el?.dataset.lines || '[]');
    return lines.length ? lines[0].replace(/[，。；]$/, '') : '';
  };

  async function doShare() {
    const el = currentPoem();
    const url = shareUrl(el);
    const title = shareTitle(el);
    const text = shareText(el);

    if (isWeChat) { showWxTip(); return; }

    if (isMobile && navigator.share) {
      try {
        await navigator.share({ title, text: `${text}\n——严美珠`, url });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    // 兜底：复制链接
    try {
      await navigator.clipboard.writeText(`${title}\n${text}\n${url}`);
      toast('已复制，粘贴到微信里发送');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = `${title}\n${text}\n${url}`;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      toast(ok ? '已复制，粘贴到微信里发送' : '请长按页面复制地址栏链接');
    }
  }

  function showWxTip() {
    let tip = $('.wx-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'wx-tip';
      tip.innerHTML = `
        <div class="arrow">↗</div>
        <div class="txt">
          点右上角 <b>···</b><br>
          选 <b>分享给朋友</b><br>
          就能转发到群里
        </div>
        <button class="close">知道了</button>`;
      document.body.appendChild(tip);
      tip.addEventListener('click', (e) => {
        if (e.target.classList.contains('close') || e.target === tip) tip.classList.remove('on');
      });
    }
    tip.classList.add('on');
  }

  /* ---------- 生成竖版分享卡 ---------- */
  function loadImg(img) {
    return new Promise((res, rej) => {
      if (img.complete && img.naturalWidth) return res(img);
      img.onload = () => res(img);
      img.onerror = rej;
    });
  }

  function drawVertical(g, text, x, y, size, color, spacing = 0.12, weight = '400') {
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.font = `${weight} ${size}px "Noto Serif SC","Songti SC",STSong,serif`;
    const step = size * (1 + spacing);
    let cy = y;
    for (const ch of [...text]) {
      g.fillText(ch, x, cy);
      cy += step;
    }
    return cy;
  }

  async function makePoster() {
    const el = currentPoem();
    const W = 1080, H = 1620;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');

    // 底图
    const img = $('.bg img', el);
    try {
      await loadImg(img);
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } catch {
      g.fillStyle = '#f7f3e9'; g.fillRect(0, 0, W, H);
    }

    // 纸雾
    const lg = g.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, 'rgba(247,243,233,0)');
    lg.addColorStop(.40, 'rgba(247,243,233,.12)');
    lg.addColorStop(.68, 'rgba(247,243,233,.88)');
    lg.addColorStop(.86, 'rgba(247,243,233,.975)');
    lg.addColorStop(1, 'rgba(247,243,233,.985)');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);

    // 顶底压边
    const tg = g.createLinearGradient(0, 0, 0, H);
    tg.addColorStop(0, 'rgba(247,243,233,.42)');
    tg.addColorStop(.16, 'rgba(247,243,233,0)');
    tg.addColorStop(.80, 'rgba(247,243,233,0)');
    tg.addColorStop(1, 'rgba(247,243,233,.66)');
    g.fillStyle = tg; g.fillRect(0, 0, W, H);

    // 竖排正文
    const title = el.dataset.title || '';
    const lines = JSON.parse(el.dataset.lines || '[]');
    const date = el.dataset.date || '';
    const seal = document.body.dataset.seal || '美珠';

    const titleSize = 88, colSize = 68, gap = 40;
    let x = W - 128;
    drawVertical(g, title, x, 168, titleSize, '#1b1a17', .16, '500');
    x -= titleSize + gap + 26;
    for (const line of lines) {
      drawVertical(g, line, x, 192, colSize, '#2f2c27', .14);
      x -= colSize + gap;
    }

    // 底部纸带：给落款留出干净的底
    const band = g.createLinearGradient(0, H * 0.58, 0, H);
    band.addColorStop(0, 'rgba(247,243,233,0)');
    band.addColorStop(.26, 'rgba(247,243,233,.58)');
    band.addColorStop(.55, 'rgba(247,243,233,.92)');
    band.addColorStop(1, 'rgba(247,243,233,.985)');
    g.fillStyle = band;
    g.fillRect(0, H * 0.58, W, H * 0.42);

    // 落款：右下竖排
    const sigSize = 38;
    const sigX = W - 128;
    const sigTop = H - 392;
    drawVertical(g, '严美珠', sigX, sigTop, sigSize, '#3d3a34', .34);

    // 朱印
    const boxSize = 80;
    const bx = sigX - boxSize / 2;
    const by = sigTop + sigSize * 3 * 1.34 + 22;
    g.fillStyle = '#a63a2f';
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, boxSize, boxSize, 4); else g.rect(bx, by, boxSize, boxSize);
    g.fill();
    g.fillStyle = '#f7f3e9';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `500 ${boxSize * .36}px "Noto Serif SC","Songti SC",serif`;
    g.fillText(seal[0], bx + boxSize / 2, by + boxSize * .28);
    g.fillText(seal[1] || '', bx + boxSize / 2, by + boxSize * .70);

    // 页脚（左下）
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(27,26,23,.66)';
    g.font = '400 28px "Noto Serif SC","Songti SC",serif';
    g.fillText(`${date}　·　美珠诗钞`, 76, H - 96);
    g.fillStyle = 'rgba(27,26,23,.42)';
    g.font = '400 22px "Noto Serif SC","Songti SC",serif';
    if (siteReady) {
      const host = SITE.replace(/^https?:\/\//, '');
      g.fillText(host, 76, H - 52);
    }

    return cv.toDataURL('image/jpeg', 0.92);
  }

  async function showPoster() {
    let sheet = $('.sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'sheet';
      sheet.innerHTML = `
        <img alt="分享卡">
        <div class="hint">长按图片 <b>保存</b> 或 <b>发送给朋友</b><br>分享给想给的人</div>
        <div class="row"><button class="btn back">返回</button></div>`;
      document.body.appendChild(sheet);
      sheet.addEventListener('click', (e) => {
        if (e.target === sheet || e.target.classList.contains('back')) sheet.classList.remove('on');
      });
    }
    const imgEl = $('img', sheet);
    sheet.classList.add('on');
    if (!imgEl.dataset.ready) {
      imgEl.style.opacity = 0;
      try {
        imgEl.src = await makePoster();
        imgEl.dataset.ready = '1';
        imgEl.style.opacity = 1;
      } catch (e) { sheet.classList.remove('on'); toast('生成失败，可先截图分享'); }
    }
  }

  /* ---------- 轻音乐 ---------- */
  const musicBtn = $('[data-action="music"]');
  let musicAudio = null, musicOn = false;
  function ensureMusic() {
    if (musicAudio) return musicAudio;
    musicAudio = new Audio('assets/poem-music.mp3');
    musicAudio.loop = true;
    musicAudio.volume = 0.0;   // 先静音加载，用户点了再渐入
    musicAudio.preload = 'none';
    return musicAudio;
  }

  function setMusic(flag) {
    if (flag === musicOn) return;
    musicOn = flag;
    if (musicOn) {
      const a = ensureMusic();
      a.volume = 0;
      a.play().catch(() => { musicOn = false; toast('无法播放音乐'); return; });
      const ramp = setInterval(() => {
        if (!musicOn) { clearInterval(ramp); return; }
        a.volume = Math.min(1, a.volume + 0.05);
        if (a.volume >= 1) clearInterval(ramp);
      }, 120);
      if (musicBtn) musicBtn.classList.add('on');
    } else {
      if (musicAudio) {
        const a = musicAudio;
        const ramp = setInterval(() => {
          a.volume = Math.max(0, a.volume - 0.05);
          if (a.volume <= 0) { clearInterval(ramp); a.pause(); }
        }, 80);
      }
      if (musicBtn) musicBtn.classList.remove('on');
    }
  }

  /* ---------- 绑定 ---------- */
  $$('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = btn.dataset.action;
      if (a === 'share') doShare();
      else if (a === 'poster') showPoster();
      else if (a === 'music') setMusic(!musicOn);
      else if (a === 'copy') {
        navigator.clipboard?.writeText(shareUrl(currentPoem()))
          .then(() => toast('链接已复制'))
          .catch(() => toast('复制失败'));
      }
    });
  });

  /* ---------- 键盘 ---------- */
  const stage = $('.stage');
  document.addEventListener('keydown', (e) => {
    if (!stage || sections.length < 2) return;
    const cur = currentPoem();
    const i = sections.indexOf(cur);
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      const n = sections[Math.min(i + 1, sections.length - 1)];
      n.scrollIntoView({ behavior: 'smooth' });
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      const p = sections[Math.max(i - 1, 0)];
      p.scrollIntoView({ behavior: 'smooth' });
    }
  });

  setCounter(sections[0] || null);
  if (isWeChat) document.documentElement.dataset.wx = '1';
})();
