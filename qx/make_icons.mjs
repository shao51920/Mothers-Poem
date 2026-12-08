import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

const SEAL = 'assets/img/seal.png';   // 朱红「严美珠印」原图 256x256
const PAPER = '#f7f3e9';

if (!fs.existsSync(SEAL)) {
  console.log('印章图不存在:', SEAL);
  process.exit(1);
}

// 印章是白底红字 → 用 multiply 把白底转成纸色，保留朱红
const sealBuf = await sharp(SEAL)
  .resize(200, 200, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
  .toBuffer();

const makeIcon = (size, pad) => {
  const inner = size - pad * 2;
  return sharp({
    create: { width: size, height: size, channels: 4, background: PAPER },
  })
    .composite([
      { input: await0(sealBuf, inner), gravity: 'center' },
    ])
    .png()
    .toBuffer();
};

// 小工具：把印章缓冲缩到指定边长
function await0(buf, side) {
  return sharp(buf).resize(side, side, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).toBuffer();
}

// 192 / 512 主图标（留白边，iOS/Android 圆角裁切不切到印章）
for (const [size, pad] of [[192, 18], [512, 48]]) {
  const inner = size - pad * 2;
  const stamp = await sharp(SEAL)
    .resize(inner, inner, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: PAPER } })
    .composite([{ input: stamp, gravity: 'center' }])
    .png()
    .toFile(`assets/img/icon-${size}.png`);
  console.log(`✓ icon-${size}.png`);
}

// 180 Apple touch icon
{
  const size = 180, pad = 16, inner = size - pad * 2;
  const stamp = await sharp(SEAL)
    .resize(inner, inner, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: PAPER } })
    .composite([{ input: stamp, gravity: 'center' }])
    .png()
    .toFile('assets/img/apple-touch-icon.png');
  console.log('✓ apple-touch-icon.png');
}

// favicon.png（32）
{
  const size = 32;
  const stamp = await sharp(SEAL).resize(size, size, { fit: 'cover' }).toBuffer();
  await sharp(stamp).png().toFile('assets/img/favicon-32.png');
  console.log('✓ favicon-32.png');
}
