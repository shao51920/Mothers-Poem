import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');
const lines = a.split(/\r?\n/);

// 在 `let musicAudio = null, musicOn = false, curTrack = -1;` 之后插入预取
let idx = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('let musicAudio = null, musicOn = false, curTrack = -1;')) { idx = i; break; }
}
if (idx < 0) { console.log('anchor not found'); process.exit(1); }

const inject = [
  '',
  '  // 页面一加载就把三首曲子预取进浏览器缓存（只下载不播放），',
  '  // 这样自动播放或点开时不用再等网络，解决音乐迟迟不出来。',
  '  (function prefetchTracks() {',
  '    try {',
  '      for (const url of TRACKS) {',
  '        const probe = new Audio();',
  '        probe.preload = \'auto\';',
  '        probe.muted = true;',
  '        probe.src = url;',
  '        probe.load();',
  '      }',
  '    } catch (e) { /* 预取失败不影响正常播放 */ }',
  '  })();',
];
lines.splice(idx + 1, 0, ...inject);

fs.writeFileSync('assets/app.js', lines.join('\n'), 'utf8');
console.log('prefetch injected at line', idx + 2);
console.log('ok:', fs.readFileSync('assets/app.js', 'utf8').includes('prefetchTracks'));