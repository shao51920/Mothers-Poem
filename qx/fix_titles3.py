import json, re, io, sys
from collections import defaultdict, Counter

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

arr = json.load(open('content/poems-all.json.bak', encoding='utf-8'))
DROP = {'e2ce162294d6495c07f10700', 'e2ce1622f398a65a5c2d0600'}
arr = [p for p in arr if p['tid'] not in DROP]
print('基线:', len(arr))

# 诗体标注（斜杠后出现时删除）
MARKS = {'新韵', '平水韵', '七绝', '图意', '题图', '依图作', '藏头诗',
         '晴天', '雨天', '下雨', '雨', '已似夏', '照片有感', '小水休闲园', '随想'}

def clean_title(raw):
    t = raw.strip()
    # 1. 括号内容：是年份/日期的保留（去掉括号本身），否则整段删
    def br(m):
        inner = m.group(1).strip()
        if re.search(r'二〇|20\d{2}|^\d+\.\d+$', inner):
            return inner
        return ''
    t = re.sub(r'[（(]([^）)]*)[）)]', br, t)
    # 2. 斜杠分段：去掉纯标注段
    parts = re.split(r'[/／]', t)
    if len(parts) > 1:
        keep = []
        for seg in parts:
            s = seg.strip()
            if not s:
                continue
            if s in MARKS:
                continue
            if re.fullmatch(r'(20\d{2}|二〇[\d一二三四五六七八九〇]+|[\d.]+|阴天)', s):
                # 纯年份/日期段：若前面已有内容则丢弃（标注性质）
                if keep:
                    continue
            keep.append(s)
        t = ''.join(keep)
    # 3. 清掉残留空格和零宽
    t = t.replace('\u200b', '').strip()
    return t

for p in arr:
    p['_raw'] = p['title']
    p['_base'] = clean_title(p['title']) or p['title'].strip()

for p in arr:
    p['title'] = p['_base']

def dedup(arr):
    g = defaultdict(list)
    for p in arr:
        g[p['title']].append(p)
    for title, items in g.items():
        if len(items) == 1:
            continue
        items.sort(key=lambda x: x.get('ts', 0))
        for p in items:
            m = re.match(r'\d{4}年(\d{2})月(\d{2})日', p['date'])
            if m:
                p['title'] = f'{title}（{int(m.group(1))}.{int(m.group(2))}）'
        sub = defaultdict(list)
        for p in items:
            sub[p['title']].append(p)
        for t2, it2 in sub.items():
            if len(it2) > 1:
                CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
                for i, p in enumerate(it2):
                    p['title'] = f'{t2}之{CN[i]}'

dedup(arr)

for p in arr:
    p.pop('_raw', None)
    p.pop('_base', None)

json.dump(arr, open('content/poems-all.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

cnt = Counter(p['title'] for p in arr)
print('总诗数:', len(arr))
print('剩余重名:', len([1 for c in cnt.values() if c > 1]))
print('\n前 20 个标题:')
for p in arr[:20]:
    print(f'   {p["title"]!r:26} | {p["date"]}')
print('\n含年份的标题:')
for p in arr:
    if re.search(r'二[〇一三四五六七八九]{3}|20\d{2}', p['title']):
        print(f'   {p["title"]!r:28} | {p["date"]}')
