/*
 * 手绘小篆字形（传抄古文风格，纯 SVG 线条，不依赖任何字体）
 * 依据：《说文解字》字形结构与常见传抄古文写法，
 *      拉长体、等线、左右对称、字内留白均衡——是篆书的观感，不是考据级拓本。
 * 每个字输出 path/line 片段（viewBox 0 0 100 100 的“字格”内）
 */

// 美：上“羊”下“大”——羊角分叉、横画层叠、底部长弧支脚
export const MEI = {
  strokes: `
    <path d="M30 14 L36 30" />
    <path d="M70 14 L64 30" />
    <path d="M22 34 L78 34" />
    <path d="M22 46 L78 46" />
    <path d="M38 22 L38 60" />
    <path d="M62 22 L62 60" />
    <path d="M50 34 L50 62" />
    <path d="M50 60 L26 90 M50 60 L74 90" />
    <path d="M50 72 L22 92 M50 72 L78 92" />
  `,
};

// 珠：左“王”(玉)右“朱”——玉旁三横一竖，朱字木枝带短横
export const ZHU = {
  strokes: `
    <path d="M14 26 L40 26" />
    <path d="M14 46 L40 46" />
    <path d="M14 66 L40 66" />
    <path d="M27 26 L27 84" />
    <path d="M60 12 L60 88" />
    <path d="M52 30 L68 30" />
    <path d="M44 54 L76 54" />
    <path d="M60 40 L48 66 M60 40 L72 66" />
  `,
};

// 严：“𠂆”下两个口、横、竖——楷书严的竖回 MI 用繁体嚴的骨架（三“口”+“厂”）
export const YAN = {
  strokes: `
    <path d="M20 14 L34 14 M20 14 L20 28 M20 28 L34 28 M34 14 L34 28" />
    <path d="M56 14 L70 14 M56 14 L56 28 M56 28 L70 28 M70 14 L70 28" />
    <path d="M38 40 L52 40 M38 40 L38 54 M38 54 L52 54 M52 40 L52 54" />
    <path d="M12 68 L88 68" />
    <path d="M12 68 L12 94" />
    <path d="M44 80 L44 94 M64 80 L64 94" />
    <path d="M44 86 L64 86" />
  `,
};

// 印：左“爪”(改写)右“卩”竖折——印章常用形
export const YIN = {
  strokes: `
    <path d="M16 22 L30 40 L44 22" />
    <path d="M30 40 L30 82" />
    <path d="M16 50 L44 50" />
    <path d="M60 14 L60 78" />
    <path d="M60 78 L80 78 L80 92" />
    <path d="M60 32 L74 32" />
    <path d="M60 52 L74 52" />
  `,
};

export const GLYPHS = { 美: MEI, 珠: ZHU, 严: YAN, 印: YIN };

/**
 * 生成一枚竖长朱印。
 * @param {string[]} chars 从上到下的字
 * @param {object} opt
 */
export function sealSVG(chars, opt = {}) {
  const { w = 100, pad = 9, gap = 6, stroke = 4.6, seed = 5, ink = '#a63a2f', paper = '#f7f3e9' } = opt;
  const n = chars.length;
  // 字格按宽度标定，整印高度 = 上边距 * 2 + 字格 * 字数 + 字间距
  const cell = w - pad * 2;
  const h = pad * 2 + cell * n + gap * (n - 1);

  let body = '';
  chars.forEach((c, i) => {
    const g = GLYPHS[c];
    if (!g) return;
    const ox = pad;
    const oy = pad + i * (cell + gap);
    const s = cell / 100;
    body += `<g transform="translate(${ox} ${oy}) scale(${s})" fill="none" stroke="${paper}"
      stroke-width="${stroke / s}" stroke-linecap="round" stroke-linejoin="round">${g.strokes}</g>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <filter id="e${seed}" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="2" seed="${seed}" result="t"/>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="1.25" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
  <g filter="url(#e${seed})">
    <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="3" fill="${ink}"/>
  </g>
  <rect x="${pad * 0.45}" y="${pad * 0.45}" width="${w - pad * 0.9}" height="${h - pad * 0.9}" rx="1.5"
    fill="none" stroke="${paper}" stroke-opacity=".42" stroke-width="1.6"/>
  ${body}
</svg>`;
}
