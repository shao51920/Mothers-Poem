import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const OUT = 'qx/sealtest';
fs.mkdirSync(OUT, { recursive: true });

const HEAD = `<svg xmlns="http://www.w3.org/2000/svg">
<defs><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/>
<feDisplacementMap in="SourceGraphic" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
<rect width="100%" height="100%" fill="#f7f3e9"/>
<g filter="url(#rough)">
<rect x="8" y="8" width="184" height="184" rx="3" fill="#a63a2f"/>
</g>
<rect x="8" y="8" width="184" height="184" rx="3" fill="none" stroke="#f7f3e9" stroke-width="2" stroke-opacity=".55" filter="url(#rough)"/>
</svg>`;

const variants = {
  v1: { family: "'FZSTK','方正宋刻本秀楷'", label: 'FZSTK' },
  v2: { family: "'STLITI','隶书'", label: 'STLITI 隶书' },
  v3: { family: "'STXINGKA','华文行楷'", label: 'STXINGKA 行楷' },
  v4: { family: "'STXINWEI','华文新魏'", label: 'STXINWEI 新魏' },
};

for (const [k, v] of Object.entries(variants)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="400" viewBox="0 0 200 400">
<defs><filter id="r"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3"/>
<feDisplacementMap in="SourceGraphic" scale="1.4" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
<rect width="200" height="400" fill="#f7f3e9"/>
<rect x="6" y="6" width="188" height="388" rx="4" fill="#a63a2f"/>
<rect x="14" y="14" width="172" height="372" rx="2" fill="none" stroke="#f7f3e9" stroke-width="2.2" stroke-opacity=".5"/>
<text x="100" y="140" font-family="${v.family}" font-size="112" fill="#f7f3e9" text-anchor="middle">美</text>
<text x="100" y="268" font-family="${v.family}" font-size="112" fill="#f7f3e9" text-anchor="middle">珠</text>
<text x="100" y="372" font-family="${v.family}" font-size="90" fill="#f7f3e9" text-anchor="middle">印</text>
</svg>`;
  const f = `${OUT}/${k}.svg`;
  fs.writeFileSync(f, svg);
  await sharp(Buffer.from(svg)).resize(180, 360).png().toFile(`${OUT}/${k}.png`);
  console.log(k, v.label);
}

// 拼成一张对比图
const comps = [];
let i = 0;
for (const k of Object.keys(variants)) {
  const buf = await sharp(`${OUT}/${k}.png`).toBuffer();
  comps.push({ input: buf, left: 10 + i * 200, top: 10 });
  i++;
}
await sharp({ create: { width: 10 + 4 * 200, height: 380, channels: 3, background: '#141414' } })
  .composite(comps).jpeg({ quality: 92 }).toFile('qx/seal-compare.jpg');
console.log('written qx/seal-compare.jpg');
