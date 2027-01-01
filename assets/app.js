/* 美珠诗集 — 交互：进场、分享到微信、生成分享卡 */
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
          onPoemEnter(e.target);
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
  // p/ 目录下的单页，分享链接必须带 p/ 前缀；否则会生成站点根目录下的无效地址
  const inP = /\/p\/[^/]*$/.test(location.pathname);
  const rootUrl = () => {
    if (siteReady) return SITE + '/';
    if (location.origin && location.origin !== 'null') return location.origin + '/';
    return location.href.replace(/[^/]*$/, '');
  };
  const shareUrl = (el) => {
    // data-page 是构建时写入的站点内相对路径（p/xxx.html 或 xxx.html），最可靠
    let rel = (el && el.dataset.page) || null;
    if (!rel) {
      const slug = el && el.dataset.slug;
      if (slug) rel = (inP ? 'p/' : '') + slug + '.html';
    }
    if (!rel) return location.href;
    try { return new URL(rel, rootUrl()).href; } catch (e) { return location.href; }
  };
  const shareTitle = (el) => {
    const t = (el && el.dataset && el.dataset.title) || document.title;
    return `${t} · 严美珠`;
  };
  const parseLines = (el) => {
    // data-lines 是 JSON 字符串；容错处理，避免个别页面数据异常时整个分享/海报功能崩溃
    try { return JSON.parse((el && el.dataset && el.dataset.lines) || '[]'); } catch (e) { return []; }
  };
  const shareText = (el) => parseLines(el)
    .slice(0, 2)
    .map(line => line.replace(/\*/g, '').trim())
    .filter(Boolean)
    .join('\n');
  // 微信里没有 JS-SDK 就没有真卡片：复制整段文案 + 海报图，粘贴发送接近卡片效果
  const shareCopyText = (el) => {
    const rawTitle = (el && el.dataset && el.dataset.title) || document.title;
    const text = shareText(el);
    return [`《${rawTitle}》· 严美珠`, text, shareUrl(el)].filter(Boolean).join('\n');
  };

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) { /* 微信旧内核等环境走下面的兜底 */ }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, ta.value.length); } catch (e) {}
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }

  async function doShare() {
    const el = currentPoem();
    const url = shareUrl(el);
    const title = shareTitle(el);
    const text = shareText(el);
    const copy = shareCopyText(el);

    if (isWeChat) {
      // 先在点击手势内复制，再弹海报图；顺序反了复制容易被微信拦
      const copied = await copyText(copy);
      showPoster({ share: true, copied, copy });
      return;
    }

    if (isMobile && navigator.share) {
      try {
        await navigator.share({ title, text: text ? `${text}\n——严美珠` : '严美珠', url });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    // 兜底：复制整段文案
    toast(await copyText(copy) ? '已复制，粘贴到微信里发送' : '请长按页面复制地址栏链接');
  }

  /* ---------- 生成竖版分享卡 ---------- */
  function loadImg(img) {
    return new Promise((res, rej) => {
      if (img.complete && img.naturalWidth) { img.decode().then(() => res(img)).catch(() => res(img)); return; }
      img.onload = () => { img.decode().then(() => res(img)).catch(() => res(img)); };
      img.onerror = rej;
    });
  }

  function drawVertical(g, text, x, y, size, color, spacing = 0.12, weight = '400') {
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    const step = size * (1 + spacing);
    let cy = y;
    // 数据里的 *字* 是加粗标记：星号不画，标记段用粗体字重
    const segs = [];
    let bold = false, buf = [];
    for (const ch of [...text]) {
      if (ch === '*') { if (buf.length) { segs.push({ b: bold, t: buf.join('') }); buf = []; } bold = !bold; continue; }
      buf.push(ch);
    }
    if (buf.length) segs.push({ b: bold, t: buf.join('') });
    for (const seg of segs) {
      g.font = `${seg.b ? '700' : weight} ${size}px "KaiShu","KaiTi","STKaiti","Kaiti SC",楷体,serif`;
      for (const ch of [...seg.t]) {
        g.fillText(ch, x, cy);
        cy += step;
      }
    }
    return cy;
  }

  async function ensureKaiFont() {
    try {
      // 触发 canvas 使用前加载楷书，避免画布回落成宋体
      if (document.fonts && document.fonts.load) {
        await document.fonts.load('400 68px KaiShu', '永');
        await document.fonts.load('500 88px KaiShu', '永');
        await document.fonts.ready;
      }
    } catch (e) { /* 忽略 */ }
  }

  // 印章图（懒加载，海报用）
  let sealImg = null;
  function loadSealImg() {
    if (sealImg) return Promise.resolve(sealImg);
    return new Promise((res) => {
      const im = new Image();
      const ROOT = document.body.dataset.root || '';
      im.onload = () => { sealImg = im; res(im); };
      im.onerror = () => { sealImg = null; res(null); };
      im.src = ROOT + 'assets/img/seal.png';
    });
  }

  async function makePoster() {
    await ensureKaiFont();
    await loadSealImg();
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
    } catch (e) {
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
    const lines = parseLines(el);
    const dateRaw = el.dataset.date || '';
    // 日期统一成 2025.03.24 格式（与单页一致）
    const date = dateRaw.replace(/^(\d{4})年(\d{2})月(\d{2})日$/, '$1.$2.$3');
    const seal = document.body.dataset.seal || '美珠';

    // ---- 竖排正文：从右起排，记录每列最低点与最左列 x ----
    let titleSize = 88, colSize = 68, gap = 40;
    const topY = 168;
    // 标题过长（>7字）自动缩字号，保证标题 + 诗句 + 落款都能排在画布内
    const titleChars = [...(title || '')].length;
    const maxTitleH = H * 0.42;
    if (titleChars * titleSize * 1.16 > maxTitleH) {
      titleSize = Math.floor(maxTitleH / (titleChars * 1.16));
      titleSize = Math.max(titleSize, 44);
    }
    // 列数多时整体收窄，否则落款和左侧诗句会被画布右边裁掉
    // 总宽 = 标题列 + 所有正文列 + 落款列 + 左边距
    const totalW = () => (titleSize + gap + 26) + lines.length * (colSize + gap) + 34;
    const availW = W - 128 - 40;
    if (totalW() > availW) {
      const k = availW / totalW();
      titleSize = Math.max(44, Math.round(titleSize * k));
      colSize = Math.max(30, Math.round(colSize * k));
      gap = Math.max(12, Math.round(gap * k));
      let guard = 0;
      while (totalW() > availW && guard++ < 60) {
        if (colSize > 30) colSize--;
        else if (gap > 12) gap--;
        else if (titleSize > 40) titleSize--;
      }
    }
    let maxBottom = topY;      // 诗块最底部 y
    let minX = W - 128;        // 诗句最左列 x（最后一行所在列）

    let x = W - 128;

    // ---- 竖线：与单页 rules 一致，每列左侧一条 ----
    const RULE_COLOR = 'rgba(30,29,26,.13)';
    const RULE_W = 1.6;
    const ruleX = (cx, size) => cx - size * 0.62;   // 列左缘
    const drawRule = (cx, size, top, bottom) => {
      g.strokeStyle = RULE_COLOR;
      g.lineWidth = RULE_W;
      g.beginPath();
      g.moveTo(ruleX(cx, size), top);
      g.lineTo(ruleX(cx, size), bottom);
      g.stroke();
    };

    // 标题列（不画竖线，与网页 .verse .title{border-left:none} 一致）
    const titleBottom = drawVertical(g, title, x, topY, titleSize, '#1b1a17', .16, '500');
    maxBottom = Math.max(maxBottom, titleBottom);
    x -= titleSize + gap + 26;

    // 诗句各列：先画竖线，再画字
    for (const line of lines) {
      const lineTop = topY + 24;
      const charCount = [...line].length;
      const lineBottom = lineTop + charCount * colSize * 1.14;
      drawRule(x, colSize, lineTop - 10, lineBottom + 6);
      const btm = drawVertical(g, line, x, lineTop, colSize, '#2f2c27', .14);
      maxBottom = Math.max(maxBottom, btm);
      minX = x;
      x -= colSize + gap;
    }

    // ---- 落款：与单页一致——最后一句诗左边一列，落款+印章整体与诗句底部平行 ----
    const sigSize = 38;
    const sealBox = 64;
    const sealGap = 14;                        // 落款与印章之间
    const sigX = minX - (colSize + gap);       // 诗句最左列再往左一列
    const sigTextH = sigSize * 3 * 1.30;       // 三字竖排高度
    const sigBlockH = sigTextH + sealGap + sealBox;   // 落款+印章总高
    // 整块底部对齐诗句末字底部 → 不超出诗句
    const sigTop = maxBottom - sigBlockH;
    // 落款列竖线（与单页 .siggroup 一致）
    drawRule(sigX, sigSize, sigTop - 8, maxBottom + 4);
    drawVertical(g, '严美珠', sigX, sigTop, sigSize, '#3d3a34', .34);

    // 朱印：贴真实「严美珠印」印章图（与网页一致），紧接落款下方
    const bx = sigX - sealBox / 2;
    const by = sigTop + sigTextH + sealGap;
    if (sealImg && sealImg.complete && sealImg.naturalWidth > 0) {
      g.drawImage(sealImg, bx, by, sealBox, sealBox);
    } else {
      // 兜底：图片没加载出来时用红色方块
      g.fillStyle = '#a63a2f';
      g.beginPath();
      if (g.roundRect) g.roundRect(bx, by, sealBox, sealBox, 3); else g.rect(bx, by, sealBox, sealBox);
      g.fill();
      g.fillStyle = '#f7f3e9';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `500 ${sealBox * .38}px "KaiShu","KaiTi","STKaiti",楷体,serif`;
      g.fillText(seal[0], bx + sealBox / 2, by + sealBox * .28);
      g.fillText(seal[1] || '', bx + sealBox / 2, by + sealBox * .70);
    }


    // 左上角：品牌胶囊（与网页顶栏一致）
    (function drawBrand() {
      const txt = '美珠诗集';
      const fs2 = 30;
      g.font = `500 ${fs2}px "KaiShu","KaiTi","STKaiti",楷体,serif`;
      g.textAlign = 'left'; g.textBaseline = 'middle';
      const tw = g.measureText(txt).width;
      const padX = 26, padY = 16;
      const bw = tw + padX * 2;
      const bh = fs2 + padY * 2;
      const bxp = 72, byp = 64;
      // 胶囊底
      g.strokeStyle = '#a63a2f';
      g.lineWidth = 2.5;
      g.fillStyle = 'rgba(247,243,233,.62)';
      g.beginPath();
      if (g.roundRect) g.roundRect(bxp, byp, bw, bh, bh / 2); else g.rect(bxp, byp, bw, bh);
      g.fill(); g.stroke();
      // 文字
      g.fillStyle = '#a63a2f';
      g.fillText(txt, bxp + padX, byp + bh / 2 + 1);
    })();

    // 页脚（左下）：只留日期与站点域名，品牌已在左上角
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(27,26,23,.62)';
    g.font = '400 28px "KaiShu","KaiTi","STKaiti",楷体,serif';
    g.fillText(date, 76, H - 96);
    g.fillStyle = 'rgba(27,26,23,.40)';
    g.font = '400 22px "KaiShu","KaiTi","STKaiti",楷体,serif';
    if (siteReady) {
      const host = SITE.replace(/^https?:\/\//, '');
      g.fillText(host, 76, H - 52);
    }

    return cv.toDataURL('image/jpeg', 0.92);
  }

  async function showPoster(opts) {
    const shareMode = !!(opts && opts.share);
    let sheet = $('.sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-label', '分享卡');
      sheet.innerHTML = `
        <img alt="分享卡">
        <div class="hint">长按图片保存或转发</div>
        <textarea class="share-copy" readonly rows="4" aria-label="分享文案"></textarea>
        <div class="row"><button class="btn recopy">再复制文案</button><button class="btn back">返回</button></div>`;
      document.body.appendChild(sheet);
      sheet.addEventListener('click', async (e) => {
        if (e.target.classList.contains('recopy')) {
          const ok = await copyText($('.share-copy', sheet).value);
          $('.hint', sheet).textContent = ok
            ? '文案已复制 ✓ 长按图片转发给朋友，再粘贴文案一起发'
            : '没复制成，长按框里文字手动复制';
          return;
        }
        if (e.target === sheet || e.target.classList.contains('back')) sheet.classList.remove('on');
      });
    }
    const imgEl = $('img', sheet);
    const hintEl = $('.hint', sheet);
    const copyEl = $('.share-copy', sheet);
    sheet.classList.toggle('share-mode', shareMode);
    copyEl.value = shareMode ? (opts.copy || '') : '';
    hintEl.textContent = shareMode
      ? (opts.copied
        ? '文案已复制 ✓ 长按图片转发给朋友，再粘贴文案一起发'
        : '长按图片转发给朋友；文案在下面，长按框里文字复制')
      : '长按图片保存或转发';
    imgEl.style.display = '';
    sheet.classList.add('on');
    // 每次点击都重新生成当前诗的卡（修复：之前缓存导致一直显示第一张）
    imgEl.style.opacity = 0;
    try {
      imgEl.src = await makePoster();
      imgEl.style.opacity = 1;
    } catch (e) {
      if (shareMode) {
        // 图没生成出来也别关：文案框还在，能先复制文案发出去
        imgEl.style.display = 'none';
        hintEl.textContent = '图片生成失败，先复制下面的文案发送';
      } else {
        sheet.classList.remove('on');
        toast('生成失败，可先截图分享');
      }
    }
  }

  /* ---------- 轻音乐（3 首轮流播放，打开随机首曲，切诗不换曲） ---------- */
  const musicBtn = $('[data-action="music"]');
  const ROOT = document.body.dataset.root || '';
  // 优先 opus（体积约小 15-50%），不支持时回退 mp3
  const _probe = document.createElement('audio');
  const OPUS_OK = !!(_probe.canPlayType && _probe.canPlayType('audio/ogg; codecs=opus'));
  const TRACKS = [
    OPUS_OK ? 'music-liuguang.ogg' : 'music-liuguang.mp3',
    OPUS_OK ? 'music-canon.ogg' : 'music-canon.mp3',
    OPUS_OK ? 'music-qingjing.ogg' : 'music-qingjing.mp3',
  ].map(t => ROOT + 'assets/' + t);
  const TARGET_VOL = 0.1;   // 打开即播，音量 10%
  
  /* ---------- 今日推荐：由 build.mjs 在构建时按日期选定并写死，前端不再轮换 ----------
   * 原因：前端替换 stage.innerHTML 后 sections 缓存不更新、新节点缺 data-*，
   * 导致屏幕显示 A 诗而「分享/保存」仍是构建日那首旧诗。统一在构建时定死最稳。
   */

let musicAudio = null, musicOn = false, curTrack = -1, userPaused = false;
  // 跨页续播的目标位置（还没 seek 成功时记在这里）。
  // 保存进度时用它而不是 audio.currentTime，避免新页面还没跳到
  // 上一页的位置、currentTime 还是 0 时，就把存好的进度覆盖成 0。
  let pendingSeek = null;
  function effectiveTime() {
    if (pendingSeek != null) return pendingSeek;
    return musicAudio ? (musicAudio.currentTime || 0) : 0;
  }
  // 跳到续播位置；元数据没到就等 loadedmetadata，canplay 时再补一次
  // （部分微信 X5 内核对太早的 seek 会直接忽略）。
  function seekWhenReady(a, t) {
    pendingSeek = t;
    const apply = () => {
      if (pendingSeek == null) return;
      try {
        const d = a.duration;
        a.currentTime = (isFinite(d) && d > 0 && t >= d) ? 0 : t;
      } catch (e) {}
      const d = a.duration;
      if (Math.abs((a.currentTime || 0) - t) < 1.5 || (isFinite(d) && d > 0 && t >= d)) pendingSeek = null;
    };
    if (a.readyState >= 1) apply();
    else a.addEventListener('loadedmetadata', apply, { once: true });
    a.addEventListener('canplay', apply, { once: true });
  }

  // 音乐预取：只取元数据（不再一进页面就下完三首、白白耗费用户流量）；
  // 真正需要播放时由 ensureMusic 加载对应曲目。iOS Safari 会忽略 preload，用户点开才下载。
  (function prefetchTracks() {
    try {
      for (const url of TRACKS) {
        const probe = new Audio();
        probe.preload = 'metadata';
        probe.muted = true;
        probe.src = url;
      }
    } catch (e) { /* 预取失败不影响正常播放 */ }
  })();

  // 顺序下一首：0→1→2→0→1→2…
  function nextTrack() {
    return (curTrack + 1) % TRACKS.length;
  }

  function ensureMusic() {
    if (musicAudio) return musicAudio;
    musicAudio = new Audio();
    musicAudio.loop = false;
    musicAudio.volume = 0.0;
    musicAudio.preload = 'auto';
    musicAudio.addEventListener('ended', () => {
      if (!musicOn) return;
      playTrack(nextTrack(), true);
    });
    return musicAudio;
  }

  function fadeTo(a, target, step = 0.05, ms = 100) {
    clearInterval(a._fade);
    a._fade = setInterval(() => {
      const d = target - a.volume;
      if (Math.abs(d) <= step) { a.volume = target; clearInterval(a._fade); if (target === 0) a.pause(); return; }
      a.volume += d > 0 ? step : -step;
    }, ms);
  }

  function playTrack(idx, fade = false, forceMp3 = false, startAt = 0) {
    const a = ensureMusic();
    curTrack = idx;
    let src = TRACKS[curTrack];
    // 部分安卓内核（X5 等）canPlayType 报支持 opus-ogg 但实际播不出：
    // ogg 起播失败时自动换同曲 mp3 再试一次，保证必响（进度一并带过去）。
    if (forceMp3) src = src.replace(/\.ogg$/, '.mp3');
    a.src = src;
    if (startAt > 0) seekWhenReady(a, startAt);
    else { pendingSeek = null; try { a.currentTime = 0; } catch (e) {} }
    a.volume = fade ? 0 : TARGET_VOL;
    a.play().then(() => {
      if (fade) fadeTo(a, TARGET_VOL);
    }).catch(() => {
      if (!forceMp3 && /\.ogg$/.test(src)) { playTrack(idx, fade, true, effectiveTime()); return; }
      musicOn = false;
      if (musicBtn) musicBtn.classList.remove('on');
    });
  }

  function setMusic(flag) {
    if (flag === musicOn) return;
    musicOn = flag;
    userPaused = !flag;
    if (musicOn) {
      // 由用户手势触发（点按钮 / 首次交互兜底），此时可以解除静音
      const a = ensureMusic();
      a.muted = false;
      unmuted = true;
      if (a.src && curTrack >= 0) {
        // 曲目已经加载好（自动播放被拒等手势 / 用户暂停后恢复）：
        // 原地续播，绝不重设 src 和 currentTime——
        // 否则点链接跳转那一下会先把进度清零，新页面就从头开始。
        a.volume = 0;
        a.play().then(() => fadeTo(a, TARGET_VOL)).catch(() => {
          if (/\.ogg($|\?)/.test(a.src)) { playTrack(curTrack, true, true, effectiveTime()); return; }
          musicOn = false;
          if (musicBtn) musicBtn.classList.remove('on');
        });
      } else {
        // 还没加载过（比如上一页暂停过、这页没自动播）：按存好的曲目和进度续
        const st = readState();
        if (st && typeof st.track === 'number' && st.track >= 0 && st.track < TRACKS.length) {
          playTrack(st.track, true, false, st.time || 0);
        } else {
          playTrack(Math.floor(Math.random() * TRACKS.length), true);
        }
      }
      if (musicBtn) musicBtn.classList.add('on');
      writeState({ on: true, unmuted: true, track: curTrack, time: effectiveTime() });
    } else {
      // 暂停：立刻静音并暂停，避免渐隐期间 flush() 把 paused=false 误写成 on:true
      if (musicAudio) {
        clearInterval(musicAudio._fade);
        musicAudio.volume = 0;
        try { musicAudio.pause(); } catch (e) {}
      }
      if (musicBtn) musicBtn.classList.remove('on');
      // 只有用户真的点了按钮才记暂停；切页/卸载不走这里
      try {
        const cur = JSON.parse(sessionStorage.getItem('music:state') || '{}');
        sessionStorage.setItem('music:state', JSON.stringify({
          on: false, track: curTrack >= 0 ? curTrack : (cur.track != null ? cur.track : -1), time: effectiveTime(), unmuted: cur.unmuted != null ? cur.unmuted : false,
        }));
      } catch (e) {}
    }
  }

  // 打开页面即尝试播放；浏览器策略会拦截无交互的有声自动播放，
  // 于是先静音自动播放，首次触摸/点击/滚动后渐入到 0.1（10% 音量）。
  // ---------- 跨页续播：切诗/切目录时音乐不换曲、不从头开始 ----------
  const MK = 'music:state';          // sessionStorage 键
  const readState = () => {
    try { return JSON.parse(sessionStorage.getItem(MK) || 'null'); } catch (e) { return null; }
  };
  const writeState = (patch) => {
    try {
      const cur = readState() || {};
      sessionStorage.setItem(MK, JSON.stringify({ ...cur, ...patch }));
    } catch (e) {}
  };

  // 打开页面即尝试自动播放；浏览器策略会拦截无交互的有声播放时，
  // 先退回静音播放，用户第一次任何轻微交互（触摸/点击/滚动/按键）
  // 立刻解除静音并渐入到 0.1（10% 音量）。
  // 关键：监听器不 once、不提前移除，确保 scroll 不会把 unmute 机会消耗掉。
  let unmuted = false;
  let lastKickTry = 0;

  // 已在播放（静音）时：轻微交互就解除静音、渐入音量。
  // 点音乐按钮本身不在此处理（由按钮自己的逻辑决定播/停）。
  const onMusicBtn = (e) => !!(e && e.target && e.target.closest && e.target.closest('[data-action="music"]'));
  // 解除静音并渐入音量；返回是否真正执行了
  function unmuteCore() {
    if (!musicAudio || !musicOn || unmuted) return false;
    unmuted = true;
    musicAudio.muted = false;
    musicAudio.volume = 0;
    fadeTo(musicAudio, TARGET_VOL);
    writeState({ unmuted: true });
    if (musicBtn) musicBtn.classList.add('on');
    return true;
  }
  function unmuteNow(e) {
    if (onMusicBtn(e)) return;
    unmuteCore();
  }

  // 自动播放被彻底拒绝时：等第一次真正的用户手势，在手势调用栈里起播。
  function kickPlay(e) {
    if (onMusicBtn(e)) return;
    if (!musicAudio || musicOn || userPaused) return;
    const now = Date.now();
    if (now - lastKickTry < 800) return;
    lastKickTry = now;
    setMusic(true);
  }

  function bindUnmute() {
    // 只在用户明确点击/触摸/按键后才解除静音；鼠标移动、滚动、切后台不再触发出声，
    // 避免桌面端鼠标一动突然响、以及切回标签页自动出声的打扰。
    const explicit = ['click', 'pointerdown', 'touchstart', 'keydown'];
    explicit.forEach((ev) => {
      window.addEventListener(ev, unmuteNow, { passive: true, capture: true });
      document.addEventListener(ev, unmuteNow, { passive: true, capture: true });
    });
    const acts = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'];
    acts.forEach((ev) => {
      window.addEventListener(ev, kickPlay, { passive: true, capture: true });
      document.addEventListener(ev, kickPlay, { passive: true, capture: true });
    });
    // 移除 visibilitychange 解除静音；前台恢复只保存进度，不改音量
  }

  // 定期把播放进度写进 sessionStorage（每 2 秒 + 页面隐藏/卸载时）
  let saveTimer = 0;
  function startSaving() {
    if (saveTimer) return;
    saveTimer = setInterval(() => {
      if (musicAudio && musicOn && !musicAudio.paused) {
        writeState({ on: true, track: curTrack, time: effectiveTime(), unmuted });
      }
    }, 2000);
    const flush = () => {
      // 只要 audio 存在且曲目有效就保存，不依赖 musicOn
      // 用户明确暂停过（userPaused）时，无论 audio.paused 是否已生效，都记为暂停
      if (musicAudio && curTrack >= 0) {
        // on 记的是「想不想播」，不是这一瞬间 paused 没：
        // 点链接跳转时 play() 可能还没生效、audio.paused 还是 true，
        // 若据此写 on:false，新页面会误以为用户暂停了、再也不自动播。
        // 只有用户明确暂停才写 false；自动播放被拒待手势时保留上一页的 on。
        const wasOn = userPaused ? false : (musicOn ? true : ((readState() || {}).on === true));
        writeState({
          on: wasOn,
          track: curTrack,
          time: effectiveTime(),
          unmuted: unmuted || !!((readState() || {}).unmuted),
        });
      }
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }

  function tryAutoplay() {
    const st = readState();
    const a2 = ensureMusic();

    // 尊重用户上次的暂停：任何页面（包括首页）暂停过就不要再自动响。
    // 用户主动点播放按钮才会重新开始（setMusic 里会清掉这个标记）。
    if (st && st.on === false) {
      musicOn = false;
      userPaused = true;   // 别被滚动/轻触唤醒
      if (musicBtn) musicBtn.classList.remove('on');
      return;
    }

    // 续播：沿用上一页的曲目与进度；首次打开从第一首开始
    const resume = st && st.on && typeof st.track === 'number' && st.track >= 0 && st.track < TRACKS.length;
    curTrack = resume ? st.track : 0;
    a2.src = TRACKS[curTrack];
    const resumeAt = (resume && st.time > 0) ? st.time : 0;
    if (resumeAt > 0) seekWhenReady(a2, resumeAt);

    // 先直接尝试「有声」自动播放：浏览器若已信任本站（MEI 达标 / 微信桥 / 站内跳转），
    // 打开就能直接响，不需要点一下。
    const wasUnmuted = !!(resume && st.unmuted);
    a2.muted = false;
    a2.volume = wasUnmuted ? 0 : TARGET_VOL;

    bindUnmute();
    startSaving();

    const mutedFallback = () => {
      // 有声被拒 → 先静音自动播放，任意一次轻微交互再渐入音量。
      // 注意：静音阶段用户听不到，按钮保持"未播放"样子，用户点一下按钮=真正出声。
      a2.muted = true;
      a2.volume = TARGET_VOL;
      a2.play().then(() => {
        musicOn = true;
        writeState({ on: true, track: curTrack, time: effectiveTime(), unmuted: false });
      }).catch(() => {
        // 连静音都被拒：保持待命，等第一次用户手势（kickPlay）
        musicOn = false;
        if (musicBtn) musicBtn.classList.remove('on');
      });
    };

    const startPlay = () => {
      a2.play().then(() => {
        musicOn = true;
        unmuted = true;
        if (musicBtn) musicBtn.classList.add('on');
        if (wasUnmuted) { a2.volume = 0; fadeTo(a2, TARGET_VOL); }
        else { a2.volume = TARGET_VOL; }
        writeState({ on: true, track: curTrack, time: effectiveTime(), unmuted: true });
      }).catch(mutedFallback);
    };
    // 续播时先跳到上一页的位置再起播，别先从 0 响一小段再跳过去；
    // 元数据迟迟不来就最多等 1.2 秒先播，seek 到了会补上、进度也不会被覆盖。
    if (resumeAt > 0 && a2.readyState < 1) {
      let started = false;
      const go = () => { if (!started) { started = true; startPlay(); } };
      a2.addEventListener('loadedmetadata', go, { once: true });
      setTimeout(go, 1200);
    } else {
      startPlay();
    }

    // 微信内置浏览器（尤其 iOS）：桥就绪那一刻允许直接有声播放
    if (isWeChat) {
      const wxGo = () => {
        if (!musicAudio || userPaused) return;
        musicAudio.muted = false;
        musicAudio.volume = TARGET_VOL;
        musicAudio.play().then(() => {
          musicOn = true;
          unmuted = true;
          if (musicBtn) musicBtn.classList.add('on');
          writeState({ on: true, track: curTrack, time: effectiveTime(), unmuted: true });
        }).catch(() => {});
      };
      if (typeof WeixinJSBridge !== 'undefined') wxGo();
      else document.addEventListener('WeixinJSBridgeReady', wxGo, false);
    }
  }

  // 切诗不换曲（onPoemEnter 保留空实现：切诗时音乐继续播，不换曲）
  function onPoemEnter() {}

  // 浏览器后退/前进走 bfcache 时页面不重跑、audio 可能被系统暂停：
  // 回来时原地续播（不重设 src/进度）；用户明确暂停过的不打扰。
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted || !musicAudio || !musicOn || userPaused) return;
    if (musicAudio.paused) musicAudio.play().catch(() => {});
  });

  /* ---------- 绑定 ---------- */
  // Esc 统一关闭所有已打开的弹层（无障碍：键盘用户能退出对话框）
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    $$('.intro-modal.on, .search-layer.on, .sheet.on').forEach(el => el.classList.remove('on'));
  });

  $$('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = btn.dataset.action;
      if (a === 'share') doShare();
      else if (a === 'poster') showPoster();
      else if (a === 'music') {
        // 静音自动播放进行中（音乐在播但没声）：第一次点按钮=解除静音出声，
        // 而不是暂停——否则用户以为没响，点一下反而关了。
        if (musicOn && !unmuted && unmuteCore()) return;
        setMusic(!musicOn);
      }
      else if (a === 'intro') {
        const m = document.querySelector('[data-intro-modal]');
        if (m) m.classList.add('on');
      }
      else if (a === 'intro-close') {
        const m = document.querySelector('[data-intro-modal]');
        if (m) m.classList.remove('on');
      }
      else if (a === 'random') {
        const ROOT = document.body.dataset.root || '';
        fetch(ROOT + 'assets/search-index.json').then(r => r.json()).then(list => {
          // 全库随机（此前只从 2026 年的 26 首里抽，用户点「随机赏诗」通常想看全部）
          const pick = list[Math.floor(Math.random() * list.length)];
          if (pick) location.href = ROOT + (pick.featured ? pick.slug + '.html' : 'p/' + pick.slug + '.html');
        }).catch(() => toast('随机失败'));
      }
      else if (a === 'find') {
        const f = document.querySelector('[data-search]');
        if (f) f.click();
        else document.dispatchEvent(new CustomEvent('open-find'));
      }
      else if (a === 'copy') {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl(currentPoem()))
            .then(() => toast('链接已复制'))
            .catch(() => toast('复制失败'));
        } else {
          toast('复制失败');
        }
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
  tryAutoplay();
})();

/* ---------- 查找层：搜索 + 分类 ---------- */
(() => {
  const ROOT = document.body.dataset.root || '';
  let layer = null, input = null, listEl = null, catsEl = null;
  let index = null, activeCat = '';

  // 分类：全部 + 各年份（2013–2026，倒序）
  const YEARS = (() => {
    const ys = [];
    for (let y = 2026; y >= 2013; y--) ys.push(y);
    return ys;
  })();
  // 主题分类在上，年份在下
  const CATS = [
    { key: 'jieqi', label: '节气', test: p => /立春|雨水|惊蛰|春分|清明|谷雨|立夏|小满|芒种|夏至|小暑|大暑|立秋|处暑|白露|秋分|寒露|霜降|立冬|小雪|大雪|冬至|小寒|大寒/.test(p.title || '') },
    { key: 'nianjie', label: '年节', test: p => /元旦|春节|新年|除夕|元宵|端午|七夕|中秋|重阳|国庆|六一|母亲节|父亲节/.test(p.title || '') },
    { key: 'siqin', label: '思亲', test: p => /思亲|思念|怀念|忆|想念|故里|他乡|乡愁|母亲|父亲/.test(p.title || '') },
    { key: 'yongwu', label: '咏物', test: p => /花|草|树|木|茶|竹|梅|菊|兰|荷|雨|雪|风|月|云|山|水/.test(p.title || '') },
    { key: 'cangtou', label: '藏头诗', test: p => /藏头/.test(p.title || '') },
    ...YEARS.map(y => ({ key: 'y' + y, label: y + '年', test: p => p.year === y })),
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
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', '搜索诗');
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


/* ---------- 简介弹窗 + 悬浮控件 3 秒自动隐藏 ---------- */
(() => {
  const modal = document.querySelector('[data-intro-modal]');
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('on');
    });
  }

  // 需要自动隐藏的悬浮控件：右上角操作栏 + 底部导航
  const hiders = [
    document.querySelector('.home-actions'),
    document.querySelector('.bottombar-nav'),
  ].filter(Boolean);
  if (!hiders.length) return;

  let hideTimer;
  const HIDE_MS = 3000;
  const hideAll = () => hiders.forEach(el => {
    // 赏析面板展开时，底栏不藏（按钮要能再点收起）
    if (el.classList.contains('bottombar-nav')) {
      const panel = document.querySelector('[data-appreciation-panel]');
      if (panel && !panel.hidden) return;
      const recitation = document.querySelector('[data-action="recitation"].playing, [data-action="recitation"].loading');
      if (recitation) return;
    }
    el.classList.add('hide');
  });
  const showAll = () => hiders.forEach(el => el.classList.remove('hide'));
  const scheduleHide = () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideAll, HIDE_MS);
  };
  const wake = () => { showAll(); scheduleHide(); };

  // 任何交互都唤醒；滑动/点击按钮时不会误触隐藏
  ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown']
    .forEach(evt => window.addEventListener(evt, wake, { passive: true }));
  // 点按钮后重新计时，避免刚点完就消失
  document.addEventListener('click', (e) => {
    if (e.target.closest('.bbtn, .home-actions .btn')) {
      showAll(); scheduleHide();
    }
  }, { passive: true });

  wake();
})();

/* AI 赏析/朗诵开关已拆到 assets/appreciation.js、assets/recitation.js（ES5 独立脚本，兼容微信旧内核，勿在此重复绑定） */

/* ---------- 目录页：年份轮盘（右侧指示点随滚动高亮） ---------- */
(() => {
  const wheel = document.querySelector('[data-mulu-wheel]');
  if (!wheel) return;
  const panels = [...wheel.querySelectorAll('.mulu-panel')];
  if (!panels.length) return;
  // 指示点按「年份」计数（每屏两个年份），不是按屏
  const halves = [...wheel.querySelectorAll('.mulu-half')];
  const halfPanel = halves.map(h => panels.indexOf(h.closest('.mulu-panel')));

  // 生成右侧指示点
  const dots = document.createElement('div');
  dots.className = 'mulu-dots';
  halves.forEach(() => dots.appendChild(document.createElement('span')));
  document.body.appendChild(dots);
  const dotEls = [...dots.children];

  let raf = 0;
  const sync = () => {
    raf = 0;
    const top = wheel.scrollTop;
    let best = 0, bestD = Infinity;
    panels.forEach((pn, i) => {
      const d = Math.abs(pn.offsetTop - top);
      if (d < bestD) { bestD = d; best = i; }
    });
    // 当前屏内的年份点一起亮（每屏通常两个点）
    dotEls.forEach((d, i) => d.classList.toggle('on', halfPanel[i] === best));
  };
  // 记住滚动位置：从目录点进诗页再返回时，回到原处
  const SKEY = 'mulu:scroll';
  const savePos = () => { try { sessionStorage.setItem(SKEY, String(wheel.scrollTop)); } catch (e) {} };
  const restorePos = () => {
    try {
      const v = sessionStorage.getItem(SKEY);
      if (v == null) return;
      const y = parseInt(v, 10);
      if (!isNaN(y) && y > 0) wheel.scrollTop = y;
    } catch (e) {}
  };
  // 页面从 bfcache 恢复时也重新定位
  window.addEventListener('pageshow', (e) => { if (e.persisted) restorePos(); });

  wheel.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(sync);
    clearTimeout(wheel._saveT);
    wheel._saveT = setTimeout(savePos, 150);
  }, { passive: true });
  // 点击诗条时立即保存（防止跳转太快来不及存）
  wheel.addEventListener('click', (e) => {
    if (e.target.closest('.mulu-item')) savePos();
  }, { capture: true, passive: true });

  sync();
  // 恢复位置（等布局稳定后）
  requestAnimationFrame(() => { restorePos(); setTimeout(restorePos, 120); });
})();

/* ---------- 追加脚本：悬浮底栏，3 秒无操作自动隐藏 ---------- */
(() => {
  const bar = document.querySelector('.bottombar');
  if (!bar) return;
  let hideTimer;
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => bar.classList.add('hide'), 3000);
  }
  function wake() {
    bar.classList.remove('hide');
    scheduleHide();
  }
  ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'].forEach(evt =>
    window.addEventListener(evt, wake, { passive: true }));
  wake();
})();

/* ---------- 上下滑动切换上下首（p/ 单页） ---------- */
(() => {
  // 实际导航在 .bottombar-nav 里，旧版找 .nav-mid/.nav-left 永远匹配不到
  const nav = document.querySelector('.bottombar-nav');
  if (!nav) return;
  const linkOf = (txt) => [...nav.querySelectorAll('a')].find(a => a.textContent.trim() === txt);
  const prevLink = linkOf('上一首');
  const nextLink = linkOf('下一首');
  if (!prevLink || !nextLink) return;
  const getHref = (l) => l && !l.hasAttribute('aria-disabled') ? l.getAttribute('href') : null;
  let y0 = null, t0 = 0;
  const THRESHOLD = 60;   // 滑动 60px 触发
  const MS = 900;         // 900ms 内完成
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    y0 = e.touches[0].clientY;
    t0 = Date.now();
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (y0 === null) return;
    const dy = e.changedTouches[0].clientY - y0;
    const dt = Date.now() - t0;
    y0 = null;
    if (Math.abs(dy) < THRESHOLD || dt > MS) return;
    // 向上滑 = 下一首，向下滑 = 上一首（dy<0 向上）
    const url = getHref(dy < 0 ? nextLink : prevLink);
    if (url) location.href = url;
  }, { passive: true });
  // 桌面滚轮：向上滚=上一首、向下滚=下一首（节流防止误触）
  let lastWheel = Date.now();
  document.addEventListener('wheel', (e) => {
    const now = Date.now();
    if (now - lastWheel < 1200) return;
    lastWheel = now;
    const url = getHref(e.deltaY > 0 ? nextLink : prevLink);
    if (url) location.href = url;
  }, { passive: true });
})();

/* ---------- 竖排诗块自适应：列数太多时整体等比缩小，避免标题/诗句被屏幕边缘裁切 ---------- */
(() => {
  const fitAll = () => {
    for (const el of document.querySelectorAll('.poem')) {
      const v = el.querySelector('.verse');
      if (!v) continue;
      // 先恢复原始布局再测量，避免缩放后越测越小
      v.style.transform = '';
      const kids = [...v.children].filter(k => k.getBoundingClientRect().width > 0);
      if (kids.length < 2) continue;
      const rects = kids.map(k => k.getBoundingClientRect());
      const minL = Math.min(...rects.map(r => r.left));
      const maxR = Math.max(...rects.map(r => r.right));
      const w = maxR - minL;
      const avail = Math.min(window.innerWidth, document.documentElement.clientWidth) - 8;
      if (w > avail + 1) {
        const s = Math.max(0.6, avail / w);
        v.style.transformOrigin = 'top center';
        v.style.transform = `scale(${s})`;
      }
    }
  };
  let fitT = 0;
  const scheduleFit = () => { clearTimeout(fitT); fitT = setTimeout(fitAll, 100); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitAll());
  window.addEventListener('load', fitAll);
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('orientationchange', scheduleFit);
})();
