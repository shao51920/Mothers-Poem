import fs from 'node:fs';

// 收集全站用到的所有字符：诗题、诗句、界面文案
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const featured = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));

let text = '';
for (const p of [...all, ...featured]) {
  text += (p.title || '') + (p.body || '') + (p.date || '');
}
// 界面固定文案
text += '美珠诗集严严美珠读妈妈的诗今日推荐全首目录随机赏诗查找上一首下一首简介分享保存搜索关闭全部年节气年节思亲咏物藏头诗输入诗名或诗句查找没有找到换个词试试这个分类下暂时没有诗载入中知道了返回长按图片保存或转发链接已复制复制失败生成失败可先截图分享向下滑动正在播放轻音乐暂停播放美珠印';

const chars = [...new Set([...text])].filter(c => c.trim()).sort();
console.log('唯一字符数:', chars.length);
fs.writeFileSync('qx/charset.txt', chars.join(''), 'utf8');
console.log('已写 qx/charset.txt');