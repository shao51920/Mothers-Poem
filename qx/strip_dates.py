import json, re, io, sys
from collections import defaultdict, Counter

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

F = 'content/poems-all.json'
arr = json.load(open(F, encoding='utf-8'))
print('原始诗数:', len(arr))

CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
      '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
      '二十一', '二十二', '二十三', '二十四', '二十五', '二十六', '二十七', '二十八', '二十九', '三十']

# ---- 1. 剥离标题里所有由我加的日期数字和「之一/之二」后缀 ----
for p in arr:
    t = p['title']
    # 去掉尾部 「 9.19」这类日期
    t = re.sub(r'\s*\d{1,2}\.\d{1,2}$', '', t)
    # 去掉尾部「之一」「之二」…（可能后面还跟日期，已上一步处理）
    t = re.sub(r'之[一二三四五六七八九十]+$', '', t)
    # 去掉尾部「 2018」「2018」这类年份（我加的）
    t = re.sub(r'\s*20\d{2}$', '', t)
    p['_base'] = t.strip()

# ---- 2. 按「基础标题 + 年份」分组，同组内多首才加之一/之二 ----
groups = defaultdict(list)
for p in arr:
    year = p['date'][:4]
    groups[(p['_base'], year)].append(p)

for (base, year), items in groups.items():
    if len(items) == 1:
        items[0]['title'] = base
    else:
        items.sort(key=lambda x: x.get('ts', 0))
        for i, p in enumerate(items):
            p['title'] = f'{base}之{CN[i]}' if i < len(CN) else f'{base}之{i + 1}'

for p in arr:
    p.pop('_base', None)

json.dump(arr, open(F, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

cnt = Counter(p['title'] for p in arr)
rest = {t: c for t, c in cnt.items() if c > 1}
print('\n总诗数:', len(arr))
print('全局重名（不同年份同名，按要求不管）:', len(rest))
for t, c in list(rest.items())[:8]:
    print(f'   {t} × {c}')

print('\n含日期数字的标题:', len([1 for p in arr if re.search(r'\d+\.\d+$', p['title'])]))
print('含括号的标题:', len([1 for p in arr if '（' in p['title'] or '(' in p['title']]))

print('\n标题示例:')
for p in arr[:10]:
    print(f'   {p["title"]!r:26} | {p["date"]}')
print('\n带之一/之二的:')
shown = 0
for p in arr:
    if re.search(r'之[一二三四五六七八九十]+$', p['title']):
        print(f'   {p["title"]!r:26} | {p["date"]}')
        shown += 1
        if shown >= 10:
            break
