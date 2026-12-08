import fs from 'node:fs';

const check = (f, needles) => {
  try {
    const buf = fs.readFileSync(f);
    // 检查 BOM
    const hasBOM = buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF;
    const text = buf.toString('utf8');
    // 检查替换字符或典型乱码模式
    const hasReplacement = text.includes('\uFFFD');
    const needleHit = needles.filter(n => text.includes(n));
    // 检查是否包含大量 GBK 乱码特征（常见乱码字符）
    const mojibake = (text.match(/[缇庣璇楅挒閫夌彔锛熻偤]/g) || []).length;
    console.log(`${f}: BOM=${hasBOM} replacement=${hasReplacement} mojibake=${mojibake} needles_ok=${needleHit.length}/${needles.length}${needleHit.length ? ' 缺:' + needles.filter(n=>!text.includes(n)).join(',') : ''}`);
  } catch (e) { console.log(`${f}: ERR ${e.message}`); }
};

check('build.mjs', ['美珠诗钞', 'poemsAll', 'topbar(', 'mulu.html']);
check('assets/style.css', ['美珠诗钞', '全诗目录页', 'mulu-heading', 'narrow']);
check('site.config.json', ['美珠诗钞', '全诗集', 'shi.qingye520.xyz']);
check('404.html', ['美珠诗钞']);
check('manifest.webmanifest', ['美珠诗钞']);