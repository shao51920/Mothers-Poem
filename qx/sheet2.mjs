import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

const picks = ['mumianhua', 'xiwang-jinqiu', 'hanlu', 'xianshi-aishushi', 'chongyang-siqin', 'dongzhi-23'];
const W = 300, H = 534, GAP = 6;
const comps = [];
let i = 0;
for (const s of picks) {
  const buf = await sharp(`img/${s}.png`).resize(W, H, { fit: 'cover' }).toBuffer();
  comps.push({ input: buf, left: i * (W + GAP) + GAP, top: GAP });
  i++;
}
await sharp({ create: { width: picks.length * (W + GAP) + GAP, height: H + 2 * GAP, channels: 3, background: '#111' } })
  .composite(comps).jpeg({ quality: 88 }).toFile('qx/check6.jpg');
console.log('ok', picks.join(', '));
