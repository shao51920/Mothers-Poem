import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

// favicon 小尺寸下篆刻笔画会糊，改用「方印轮廓 + 简单笔画」的简化版
// 32/48 两档，用 SVG 渲染（sharp 内置 librsvg）
const makeFaviconSvg = (size) => {
  const s = size;
  const r = Math.round(s * 0.10);        // 圆角
  const m = Math.round(s * 0.13);        // 外边距
  const bw = Math.round(s * 0.075);      // 边框粗
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" fill="#f7f3e9"/>
  <rect x="${m}" y="${m}" width="${s - m * 2}" height="${s - m * 2}" rx="${r}" ry="${r}"
        fill="none" stroke="#a63a2f" stroke-width="${bw}"/>
  <text x="${s / 2}" y="${s / 2}" font-family="Songti SC,SimSun,serif"
        font-size="${Math.round(s * 0.52)}" font-weight="700" fill="#a63a2f"
        text-anchor="middle" dominant-baseline="central">珠</text>
</svg>`;
};

for (const size of [32, 48, 96]) {
  await sharp(Buffer.from(makeFaviconSvg(size))).png().toFile(`assets/img/favicon-${size}.png`);
  console.log(`✓ favicon-${size}.png`);
}

// apple-touch-icon 用完整印章（尺寸够大，能看清）
const PAPER = '#f7f3e9';
for (const [size, pad] of [[180, 14]]) {
  const inner = size - pad * 2;
  const stamp = await sharp('assets/img/seal.png')
    .resize(inner, inner, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: PAPER } })
    .composite([{ input: stamp, gravity: 'center' }])
    .png()
    .toFile('assets/img/apple-touch-icon.png');
  console.log('✓ apple-touch-icon.png');
}
