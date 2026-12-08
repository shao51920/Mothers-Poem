import fs from 'node:fs';
let a = fs.readFileSync('assets/app.js', 'utf8');

// 找到错误拼接点：'})();集 — 交互：进场、分享到微信、生成分享卡 */'
const badMark = '})();集 — 交互：进场、分享到微信、生成分享卡 */';
const i = a.indexOf(badMark);
if (i < 0) { console.log('marker not found'); process.exit(1); }

// 保留第一段（到 '})();' 为止），丢弃后面重复的整段
const head = a.slice(0, i + '})();'.length);
fs.writeFileSync('assets/app.js', head, 'utf8');
console.log('trimmed. length:', head.length);
console.log('tail:', head.slice(-120));