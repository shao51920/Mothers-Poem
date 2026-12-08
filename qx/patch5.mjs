import fs from 'node:fs';
let c = fs.readFileSync('assets/style.css', 'utf8');
const lines = c.split(/\r?\n/);

function insertAfter(selectorLine, newLine, limitCount = 1) {
  let done = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith(selectorLine)) {
      lines.splice(i + 1, 0, newLine);
      done++;
      if (done >= limitCount) return true;
      i++;
    }
  }
  return false;
}

// .verse{ 后加 font-family
let ok1 = false;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === '.verse{') {
    // 找到 font-feature-settings 行插入
    for (let j = i; j < i + 15; j++) {
      if (lines[j].includes('font-feature-settings:"vert"')) {
        lines.splice(j + 1, 0, '  font-family:var(--kai);       /* 诗文正文：楷书 */');
        ok1 = true;
        break;
      }
    }
    break;
  }
}

// .verse .title{ 里把 title-font 换成 kai
let ok2 = false;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === '.verse .title{') {
    for (let j = i; j < i + 4; j++) {
      if (lines[j].includes('font-family:var(--title-font)')) {
        lines[j] = lines[j].replace('var(--title-font)', 'var(--kai)');
        ok2 = true;
        break;
      }
    }
    break;
  }
}

// .verse .sig{ 加 font-family
let ok3 = false;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === '.verse .sig{') {
    lines.splice(i + 1, 0, '  font-family:var(--kai);');
    ok3 = true;
    break;
  }
}

fs.writeFileSync('assets/style.css', lines.join('\n'), 'utf8');
console.log('verse kai:', ok1, '| title kai:', ok2, '| sig kai:', ok3);