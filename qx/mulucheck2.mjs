import fs from 'node:fs';
const m = fs.readFileSync('mulu.html', 'utf8');

// 1. 年份行
const rows = [...m.matchAll(/<div class="mulu-row" id="yr-(\d+)">/g)].map(x => x[1]);
console.log('年份行:', rows.join(', '));

// 2. 无题编号检查
const noTitles = [...m.matchAll(/mulu-title">(无题之[^<]+)</g)].map(x => x[1]);
console.log('无题条目数:', noTitles.length, '样例:', noTitles.slice(0, 6).join(' '));

// 3. 日期格式（应为 M.D）
const dates = [...m.matchAll(/mulu-date">([^<]+)</g)].map(x => x[1]);
console.log('日期样例:', dates.slice(0, 8).join(' '));
const badDates = dates.filter(d => !/^\d{1,2}\.\d{1,2}$/.test(d));
console.log('日期不符合 M.D:', badDates.length ? badDates.slice(0, 5) : '无');

// 4. 分享/存图按钮在目录页应不存在
console.log('目录页含分享按钮:', m.includes('data-action="share"'));
console.log('目录页含存图按钮:', m.includes('data-action="poster"'));
console.log('目录页含音乐按钮:', m.includes('data-action="music"'));

// 5. 标题小字体 class
console.log('mulu-year 含箭头:', m.includes('mulu-year') && m.includes('::after') ? 'CSS 里有' : '检查CSS');

// 6. 检查一个精选诗（寒露 hanlu）和 p/ 页的标题字段是否被改成无题之N（不应该）
console.log('\n寒露页 title 标签:', fs.readFileSync('hanlu.html', 'utf8').includes('无题之') ? '被改坏!' : '正常');

// 7. 单页标题（无题之N 应显示在 p/ 页）
const pFile = fs.readdirSync('p')[0];
const pHtml = fs.readFileSync(`p/${pFile}`, 'utf8');
const t = pHtml.match(/<title>([^<]+)/)?.[1];
console.log('p/ 页样例标题:', t);