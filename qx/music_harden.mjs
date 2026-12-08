import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');

// 1. flush 时不再依赖 musicOn，只要 audio 存在且曲目有效就保存
const oldFlush = `    const flush = () => {
      if (musicAudio && musicOn) {
        writeState({ on: true, track: curTrack, time: musicAudio.currentTime, unmuted });
      }
    };`;
const newFlush = `    const flush = () => {
      // 关键：只要 audio 存在且曲目有效就保存，不依赖 musicOn
      //（旧页面卸载时 musicOn 可能已被置 false，会把暂停状态误写进去）
      if (musicAudio && curTrack >= 0) {
        writeState({
          on: musicAudio.paused ? (readState()?.on ?? true) : true,
          track: curTrack,
          time: musicAudio.currentTime || 0,
          unmuted,
        });
      }
    };`;

if (!a.includes(oldFlush)) { console.log('flush not found'); process.exit(1); }
a = a.replace(oldFlush, newFlush);

// 2. setMusic(false) 只在用户真的点了按钮时写暂停态
const oldSet = `      // 记住「用户主动暂停」，切页后不自动恢复
      try { sessionStorage.setItem('music:state', JSON.stringify({ on: false })); } catch (e) {}`;
const newSet = `      // 只有用户真的点了按钮才记暂停；切页/卸载不走这里
      try {
        const cur = JSON.parse(sessionStorage.getItem('music:state') || '{}');
        sessionStorage.setItem('music:state', JSON.stringify({
          on: false, track: cur.track ?? curTrack, time: cur.time ?? 0, unmuted: cur.unmuted ?? false,
        }));
      } catch (e) {}`;

if (!a.includes(oldSet)) { console.log('setMusic not found'); process.exit(1); }
a = a.replace(oldSet, newSet);

// 3. 恢复时容忍 time 超过曲长（旧页面存的进度可能比新曲长，或超出）
const oldSeek = `    if (resume && st.time > 0) {
      try { a2.currentTime = st.time; } catch (e) {}
    }`;
const newSeek = `    if (resume && st.time > 0) {
      const seek = () => {
        try {
          // 超出曲长就从头播，避免"卡住不动"
          const d = a2.duration;
          a2.currentTime = (isFinite(d) && d > 0 && st.time >= d) ? 0 : st.time;
        } catch (e) {}
      };
      if (a2.readyState >= 1) seek();
      else a2.addEventListener('loadedmetadata', seek, { once: true });
    }`;

if (!a.includes(oldSeek)) { console.log('seek not found'); process.exit(1); }
a = a.replace(oldSeek, newSeek);

fs.writeFileSync('assets/app.js', a, 'utf8');
console.log('flush 独立于 musicOn:', a.includes('不依赖 musicOn'));
console.log('setMusic 保留曲目:', a.includes('track: cur.track ?? curTrack'));
console.log('seek 安全处理:', a.includes('st.time >= d'));
