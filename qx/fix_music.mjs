import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');
const lines = a.split(/\r?\n/);

// 找到 tryAutoplay 函数整体
let start = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('function tryAutoplay()')) { start = i; break; }
}
if (start < 0) { console.log('tryAutoplay not found'); process.exit(1); }

// 找函数结束（从 start 往后数花括号）
let depth = 0, end = -1;
for (let i = start; i < lines.length; i++) {
  for (const ch of lines[i]) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
  }
  if (depth === 0 && i > start) { end = i; break; }
}
if (end < 0) { console.log('end not found'); process.exit(1); }
console.log('tryAutoplay 行', start + 1, '-', end + 1);

const newFn = `  // 打开页面即静音自动播放（绕开浏览器策略），
  // 用户第一次任何交互（触摸/点击/滚动/按键）立刻解除静音并渐入音量。
  // 关键：监听器不 once、不提前移除，确保 scroll 不会把 unmute 机会消耗掉。
  let unmuted = false;
  function unmuteNow() {
    if (unmuted || !musicAudio || !musicOn) return;
    unmuted = true;
    musicAudio.muted = false;
    musicAudio.volume = 0;
    fadeTo(musicAudio, TARGET_VOL);
  }

  function bindUnmute() {
    const evts = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown', 'wheel', 'scroll', 'mousemove'];
    evts.forEach((ev) => {
      window.addEventListener(ev, unmuteNow, { passive: true, capture: true });
      document.addEventListener(ev, unmuteNow, { passive: true, capture: true });
    });
    // 兜底：页面可见性变化时也试一次
    document.addEventListener('visibilitychange', () => { if (!document.hidden) unmuteNow(); });
  }

  function tryAutoplay() {
    const a2 = ensureMusic();
    curTrack = Math.floor(Math.random() * TRACKS.length);
    a2.src = TRACKS[curTrack];
    a2.muted = true;
    a2.volume = TARGET_VOL;
    bindUnmute();
    a2.play().then(() => {
      musicOn = true;
      if (musicBtn) musicBtn.classList.add('on');
      // 若浏览器允许有声自动播放（如桌面已交互过），立即解除静音
      setTimeout(() => {
        if (!a2.paused && a2.muted) {
          // 试探：取消静音，若被拒绝会抛错，保持静音等待用户交互
          try {
            a2.muted = false;
            if (a2.muted) { /* 仍静音，等交互 */ }
            else { unmuted = true; a2.volume = 0; fadeTo(a2, TARGET_VOL); }
          } catch (e) { a2.muted = true; }
        }
      }, 300);
    }).catch(() => {
      // 连静音自动播放都被拒：等用户交互后再播
      const kick = () => {
        musicOn = false;
        setMusic(true);
        window.removeEventListener('pointerdown', kick);
        window.removeEventListener('touchstart', kick);
      };
      window.addEventListener('pointerdown', kick, { once: true });
      window.addEventListener('touchstart', kick, { once: true });
    });
  }`;

lines.splice(start, end - start + 1, ...newFn.split('\n'));
fs.writeFileSync('assets/app.js', lines.join('\n'), 'utf8');
console.log('已替换');
console.log('unmuteNow:', fs.readFileSync('assets/app.js', 'utf8').includes('function unmuteNow()'));