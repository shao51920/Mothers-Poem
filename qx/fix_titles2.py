import json, re, io, sys, datetime
from collections import defaultdict, Counter

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# 从最干净的备份重建（435 首，含已删除的过年/3.12，稍后剔除）
BAK = 'content/poems-all.json.bak'
arr = json.load(open(BAK, encoding='utf-8'))

# 剔除已知非诗条目
DROP_TIDS = {
    'e2ce162294d6495c07f10700',  # 过年/二〇一八（口语，非诗）
    'e2ce1622f398a65a5c2d0600',  # 3.12·晴天（植树节散文）
}
arr = [p for p in arr if p['tid'] not in DROP_TIDS]
print('基线诗数:', len(arr))

# ---- 1. 剥掉所有「诗体标注」和括号，只留纯标题主体 ----
MARKS = ['新韵', '平水韵', '七绝', '图意', '题图', '依图作', '藏头诗', '晴天', '雨天',
         '下雨', '雨', '已似夏', '照片有感', '小水休闲园', '随想', '首', '2', ':@@']

def strip_marks(t):
    """去掉斜杠后的诗体标注、括号内容"""
    t = t.replace('（', '(').replace('）', ')')
    # 斜杠后的标注
    parts = re.split(r'[/／]', t)
    if len(parts) > 1:
        keep = [parts[0]]
        for seg in parts[1:]:
            s = seg.strip()
            if s and not re.fullmatch(r'(二〇[\d一二三四五六七八九〇]+|20\d{2}|[\d.]+|阴天|晴天|雨天|新韵|平水韵|七绝|图意|题图|依图作|藏头诗)', s):
                keep.append(s)
        t = ''.join(keep)
    # 括号内容（除非是年份）
    t = re.sub(r'\(([^)]*)\)', lambda m: '' if not re.search(r'二〇|20\d{2}', m.group(1)) else m.group(0), t)
    return t.strip()

for p in arr:
    p['_raw'] = p['title']
    p['_base'] = strip_marks(p['title'])

# ---- 2. 判断标题是否「本身含年份」----
def has_year(t):
    return bool(re.search(r'二[〇一三四五六七八九]{3}|20\d{2}', t))

with_year = [(p['_raw'], p['_base'], p['date']) for p in arr if has_year(p['_raw'])]
print('\n原标题自带年份的', len(with_year), '首:')
for raw, base, d in with_year:
    print(f'   {raw!r}  →  {base!r}')

# ---- 3. 生成最终标题 ----
for p in arr:
    p['title'] = p['_base']

# 重名处理：加月日；月日也相同 → 之一/之二
def dedup(arr):
    groups = defaultdict(list)
    for p in arr:
        groups[p['title']].append(p)
    for title, items in groups.items():
        if len(items) == 1:
            continue
        items.sort(key=lambda x: x.get('ts', 0))
        # 先加月日
        for p in items:
            m = re.match(r'\d{4}年(\d{2})月(\d{2})日', p['date'])
            if m:
                p['title'] = f'{title}（{int(m.group(1))}.{int(m.group(2))}）'
        # 仍重名 → 之一/之二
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
rest = {t: c for t, c in cnt.items() if c > 1}
print(f'\n总诗数: {len(arr)}')
print('剩余重名:', len(rest))
for t, c in list(rest.items())[:5]:
    print('   ', t, c)

print('\n标题示例（前 15）:')
for p in arr[:15]:
    print(f'   {p["title"]!r:28} | {p["date"]}')
