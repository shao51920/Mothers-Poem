import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');
const lines = a.split(/\r?\n/);

// 定位 tryAutoplay 及其后所有音乐相关函数，整块替换
let start = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('// 打开页面即静音自动播放')) { start = i; break; }
}
if (start < 0) {
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('function tryAutoplay()')) { start = i; break; }
  }
}
if (start < 0) { console.log('start not found'); process.exit(1); }

// 找 tryAutoplay 函数结束
let fStart = -1;
for (let i = start; i < lines.length; i++) {
  if (lines[i].includes('function tryAutoplay()')) { fStart = i; break; }
}
let depth = 0, end = -1;
for (let i = fStart; i < lines.length; i++) {
  for (const ch of lines[i]) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
  }
  if (depth === 0 && i > fStart) { end = i; break; }
}
if (end < 0) { console.log('end not found'); process.exit(1); }
console.log('替换行', start + 1, '-', end + 1);

const newBlock = `  // ---------- 跨页续播：切诗/切目录时音乐不换曲、不从头开始 ----------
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

  // 打开页面即静音自动播放（绕开浏览器策略），
  // 用户第一次任何交互（触摸/点击/滚动/按键）立刻解除静音并渐入音量。
  // 关键：监听器不 once、不提前移除，确保 scroll 不会把 unmute 机会消耗掉。
  let unmuted = false;
  function unmuteNow() {
    if (unmuted || !musicAudio || !musicOn) return;
    unmuted = true;
    musicAudio.muted = false;
    musicAudio.volume = 0;
    fadeTo(musicAudio, TARGET_VOL);
    writeState({ unmuted: true });
  }

  function bindUnmute() {
    const evts = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown', 'wheel', 'scroll', 'mousemove'];
    evts.forEach((ev) => {
      window.addEventListener(ev, unmuteNow, { passive: true, capture: true });
      document.addEventListener(ev, unmuteNow, { passive: true, capture: true });
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) unmuteNow(); });
  }

  // 定期把播放进度写进 sessionStorage（每 2 秒 + 页面隐藏/卸载时）
  let saveTimer = 0;
  function startSaving() {
    if (saveTimer) return;
    saveTimer = setInterval(() => {
      if (musicAudio && musicOn && !musicAudio.paused) {
        writeState({ on: true, track: curTrack, time: musicAudio.currentTime, unmuted });
      }
    }, 2000);
    const flush = () => {
      if (musicAudio && musicOn) {
        writeState({ on: true, track: curTrack, time: musicAudio.currentTime, unmuted });
      }
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }

  function tryAutoplay() {
    const st = readState();
    const a2 = ensureMusic();

    // 用户在别的页面已点过暂停 → 本页不自动播
    if (st && st.on === false) {
      musicOn = false;
      if (musicBtn) musicBtn.classList.remove('on');
      return;
    }

    // 续播：沿用上一页的曲目与进度
    const resume = st && st.on && typeof st.track === 'number' && st.track >= 0;
    curTrack = resume ? st.track : Math.floor(Math.random() * TRACKS.length);
    a2.src = TRACKS[curTrack];
    if (resume && st.time > 0) {
      try { a2.currentTime = st.time; } catch (e) {}
    }

    // 上一页已解除静音 → 本页直接有声（浏览器可能仍要求一次交互，失败则回退静音）
    const wasUnmuted = !!(resume && st.unmuted);
    a2.muted = !wasUnmuted;
    a2.volume = wasUnmuted ? 0 : TARGET_VOL;

    bindUnmute();
    startSaving();

    a2.play().then(() => {
      musicOn = true;
      if (musicBtn) musicBtn.classList.add('on');
      if (wasUnmuted) {
        unmuted = true;
        a2.volume = 0;
        fadeTo(a2, TARGET_VOL);
      }
      writeState({ on: true, track: curTrack, time: a2.currentTime, unmuted: wasUnmuted });
    }).catch(() => {
      // 有声播放被拒 → 退回静音播放
      a2.muted = true;
      a2.volume = TARGET_VOL;
      a2.play().then(() => {
        musicOn = true;
        if (musicBtn) musicBtn.classList.add('on');
        writeState({ on: true, track: curTrack, time: a2.currentTime, unmuted: false });
      }).catch(() => {
        // 连静音都拒：等交互
        const kick = () => {
          musicOn = false;
          setMusic(true);
          window.removeEventListener('pointerdown', kick);
          window.removeEventListener('touchstart', kick);
        };
        window.addEventListener('pointerdown', kick, { once: true });
        window.addEventListener('touchstart', kick, { once: true });
      });
    });
  }`;

lines.splice(start, end - start + 1, ...newBlock.split('\n'));
fs.writeFileSync('assets/app.js', lines.join('\n'), 'utf8');
console.log('已替换');
console.log('has MK:', fs.readFileSync('assets/app.js', 'utf8').includes("const MK = 'music:state'"));
