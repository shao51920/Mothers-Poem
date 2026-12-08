import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');
const lines = a.split(/\r?\n/);

// 找到旧的自隐藏 IIFE：从 "首页：简介弹窗点击遮罩关闭" 注释开始，到对应的 "})();" 结束
let start = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('简介弹窗点击遮罩关闭')) { start = i; break; }
}
if (start < 0) { console.log('anchor not found'); process.exit(1); }

// 找这个 IIFE 的结束：从 start 起第一个只有 "})();" 的行
let end = -1;
for (let i = start; i < lines.length; i++) {
  if (lines[i].trim() === '})();') { end = i; break; }
}
if (end < 0) { console.log('end not found'); process.exit(1); }

const block = [
  '/* ---------- 简介弹窗 + 悬浮控件 3 秒自动隐藏 ---------- */',
  '(() => {',
  '  const modal = document.querySelector(\'[data-intro-modal]\');',
  '  if (modal) {',
  '    modal.addEventListener(\'click\', (e) => {',
  '      if (e.target === modal) modal.classList.remove(\'on\');',
  '    });',
  '  }',
  '',
  '  // 需要自动隐藏的悬浮控件：右上角操作栏 + 底部导航',
  '  const hiders = [',
  '    document.querySelector(\'.home-actions\'),',
  '    document.querySelector(\'.bottombar-nav\'),',
  '  ].filter(Boolean);',
  '  if (!hiders.length) return;',
  '',
  '  let hideTimer;',
  '  const HIDE_MS = 3000;',
  '  const hideAll = () => hiders.forEach(el => el.classList.add(\'hide\'));',
  '  const showAll = () => hiders.forEach(el => el.classList.remove(\'hide\'));',
  '  const scheduleHide = () => {',
  '    clearTimeout(hideTimer);',
  '    hideTimer = setTimeout(hideAll, HIDE_MS);',
  '  };',
  '  const wake = () => { showAll(); scheduleHide(); };',
  '',
  '  // 任何交互都唤醒；滑动/点击按钮时不会误触隐藏',
  '  [\'pointerdown\', \'pointermove\', \'touchstart\', \'wheel\', \'scroll\', \'keydown\']',
  '    .forEach(evt => window.addEventListener(evt, wake, { passive: true }));',
  '  // 点按钮后重新计时，避免刚点完就消失',
  '  document.addEventListener(\'click\', (e) => {',
  '    if (e.target.closest(\'.bbtn, .home-actions .btn\')) {',
  '      showAll(); scheduleHide();',
  '    }',
  '  }, { passive: true });',
  '',
  '  wake();',
  '})();',
];

lines.splice(start, end - start + 1, ...block);
fs.writeFileSync('assets/app.js', lines.join('\n'), 'utf8');
console.log('auto-hide block replaced, lines', start, '-', end);