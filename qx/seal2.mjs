import { sealSVG } from '../build/seal.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');
import fs from 'node:fs';

fs.mkdirSync('qx/sealtest', { recursive: true });
const svg = sealSVG(['严', '美', '珠', '印'], { w: 104, pad: 10, gap: 7, stroke: 4.4 });
fs.writeFileSync('qx/sealtest/seal.svg', svg);
const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="480"><rect width="260" height="480" fill="#f7f3e9"/></svg>`;
const sealPng = await sharp(Buffer.from(svg)).resize({ width: 120 }).png().toBuffer();
await sharp(Buffer.from(bg)).composite([{ input: sealPng, left: 70, top: 40 }]).png().toFile('qx/sealtest/seal-v1.png');
console.log('ok');
