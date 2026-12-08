import fs from 'node:fs';
let b = fs.readFileSync('build.mjs', 'utf8');

// niceDate：精确到日 → 2026.01.01
b = b.replace(
  `function niceDate(p) {
  const m = /^(\\d{4})年(\\d{2})月/.exec(p.date || '');
  return m ? \`\${m[1]}.\${m[2]}\` : (p.date || '');
}`,
  `function niceDate(p) {
  // 精确到日：2026年01月01日 → 2026.01.01；缺日则只到月
  const m = /^(\\d{4})年(\\d{2})月(\\d{2})日/.exec(p.date || '');
  if (m) return \`\${m[1]}.\${m[2]}.\${m[3]}\`;
  const m2 = /^(\\d{4})年(\\d{2})月/.exec(p.date || '');
  return m2 ? \`\${m2[1]}.\${m2[2]}\` : (p.date || '');
}`
);

fs.writeFileSync('build.mjs', b, 'utf8');
console.log('niceDate 精确到日:', b.includes('${m[1]}.${m[2]}.${m[3]}'));