import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');
import fs from 'node:fs';

const slugs = [
  'lijiang-changwan', 'yuhou-lantian', 'mumianhua', 'xiwang-jinqiu', 'ren-zai-taxiang',
  'chongyang-siqin', 'hanlu', 'dongzhi-23', 'xianshi-aishushi', 'chongyang-xiangqiuguang',
];
const W = 360, H = 640, COLS = 5, GAP = 8;
const rows = Math.ceil(slugs.length / COLS);
const canvas = sharp({
  create: { width: COLS * W + (COLS + 1) * GAP, height: rows * H + (rows + 1) * GAP, channels: 3, background: '#1a1a1a' },
});
const comps = [];
for (let i = 0; i < slugs.length; i++) {
  const buf = await sharp(`img/${slugs[i]}.png`).resize(W, H, { fit: 'cover' }).toBuffer();
  const cx = (i % COLS) * (W + GAP) + GAP;
  const cy = Math.floor(i / COLS) * (H + GAP) + GAP;
  comps.push({ input: buf, left: cx, top: cy });
}
await canvas.composite(comps).jpeg({ quality: 88 }).toFile('qx/contact.jpg');
console.log('written qx/contact.jpg');
