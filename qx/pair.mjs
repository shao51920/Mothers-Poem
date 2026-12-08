import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

const picks = ['m2', 'm3-hanlu'];
const W = 430, H = 930, GAP = 10;
const comps = [];
let i = 0;
for (const s of picks) {
  const buf = await sharp(`shots3/${s}.png`).resize(W, H, { fit: 'cover' }).toBuffer();
  comps.push({ input: buf, left: i * (W + GAP) + GAP, top: GAP });
  i++;
}
await sharp({ create: { width: picks.length * (W + GAP) + GAP, height: H + 2 * GAP, channels: 3, background: '#111' } })
  .composite(comps).jpeg({ quality: 90 }).toFile('shots3/pair.jpg');
console.log('ok');
