import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;
const byTid = new Map(raw.map(x => [x.tid, x]));

const PICKS = [
  { tid: 'e2ce16229872d85a46a10700', slug: 'lijiang-changwan', season: '山水', scene: '漓江暮色、雾漫山峦、鸬鹚簑笠' },
  { tid: 'e2ce16224e6c325bb7df0900', slug: 'yuhou-lantian', season: '夏', scene: '雨后蓝天白云、翠竹、清风' },
  { tid: 'e2ce1622d023a25c4e1b0400', slug: 'mumianhua', season: '春', scene: '木棉落叶、新芽、耸入云天' },
  { tid: 'e2ce1622f1bdbe5bbec80400', slug: 'xiwang-jinqiu', season: '秋', scene: '秋收田野、果实、粮仓' },
  { tid: 'e2ce16229084b35bebe40900', slug: 'ren-zai-taxiang', season: '秋', scene: '黄叶堆积、异乡街巷、孤影' },
  { tid: 'e2ce1622c0e9c55b3be60a00', slug: 'chongyang-siqin', season: '秋', scene: '重阳菊花、荷残、登高望远' },
  { tid: 'e2ce16228d1cbb5b34020700', slug: 'hanlu', season: '秋', scene: '秋枫映日、西风落叶、入冬' },
  { tid: 'e2ce1622d9798565ae160f00', slug: 'dongzhi-23', season: '冬', scene: '冬日蝶影、光阴流转、新程' },
  { tid: 'e2ce162261dc235ba25f0600', slug: 'xianshi-aishushi', season: '诗心', scene: '案头书卷、一盏灯、闲读' },
  { tid: 'e2ce162225c8d16af9490100', slug: 'chongyang-xiangqiuguang', season: '秋', scene: '重阳秋光、落叶、白发青丝' },
];

const clean = (s) => (s || '')
  .replace(/\[em\]e\d+\[\/em\]/g, '')
  .replace(/\[img\][\s\S]*?\[\/img\]/g, '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/\u00a0|\u200b|\u3000/g, ' ')
  .replace(/\r/g, '')
  .trim();

const dropLine = /^(文\s*[\/／:：]?\s*)?(严美珠|文严美珠)(（兰）)?$/;
const dropTail = /^(图片来自|图\/|祝|愿|感谢|点击|更多|http)/;

const out = [];
for (const pick of PICKS) {
  const item = byTid.get(pick.tid);
  if (!item) { console.log('MISSING', pick.tid); continue; }
  const text = clean(item.content);
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  const title = lines[0].replace(/[\/／]\s*$/, '').replace(/\s*\/.*$/, '').trim();
  const rest = lines.slice(1).filter(l => !dropLine.test(l.replace(/\s/g, '')) && !dropTail.test(l));
  const body = rest.join('\n');
  out.push({
    slug: pick.slug,
    title,
    body,
    lines: rest,
    date: item.createTime,
    iso: new Date(item.created_time * 1000).toISOString(),
    ts: item.created_time,
    author: '严美珠',
    comments: item.cmtnum || 0,
    season: pick.season,
    scene: pick.scene,
    source: `https://user.qzone.qq.com/571920098/mood/${pick.tid}`,
    tid: pick.tid,
    origPics: (item.pic || []).map(p => p.url1 || p.pic_id),
  });
}

fs.mkdirSync('content', { recursive: true });
fs.writeFileSync('content/poems.json', JSON.stringify(out, null, 2), 'utf8');
console.log('poems:', out.length);
for (const p of out) {
  console.log(`\n— ${p.title} (${p.date}) 行数=${p.lines.length}`);
  console.log(p.body);
}
