import json, re, io, sys
from collections import defaultdict, Counter

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

F = 'content/poems-all.json'
arr = json.load(open(F, encoding='utf-8'))

CN = {'0': '〇', '1': '一', '2': '二', '3': '三', '4': '四',
      '5': '五', '6': '六', '7': '七', '8': '八', '9': '九'}

def cn_year(y):
    return ''.join(CN[c] for c in y)

# ---- 1. 剥离到纯标题基线（反复去前缀，直到干净）----
for p in arr:
    t = p['title']
    changed = True
    while changed:
        changed = False
        # 去中文年份前缀
        n = re.sub(r'^二[〇一三四五六七八九]{3}', '', t)
        if n != t:
            t = n; changed = True
        # 去尾部序号 -1 -2
        n = re.sub(r'-\d+$', '', t)
        if n != t:
            t = n; changed = True
        # 去尾部（3.7）这类日期
        n = re.sub(r'（\d+\.\d+）$', '', t)
        if n != t:
            t = n; changed = True
    p['_base'] = t.strip()

# ---- 2. 统一加年份前缀 ----
for p in arr:
    p['title'] = cn_year(p['date'][:4]) + p['_base']

# ---- 3. 处理重名：先加月日，仍重名再加序号 ----
groups = defaultdict(list)
for p in arr:
    groups[p['title']].append(p)

for title, items in groups.items():
    if len(items) == 1:
        continue
    items.sort(key=lambda x: x.get('ts', 0))
    # 加月日
    for p in items:
        m = re.match(r'\d{4}年(\d{2})月(\d{2})日', p['date'])
        if m:
            p['title'] = f'{title}（{int(m.group(1))}.{int(m.group(2))}）'
    # 检查是否还有重名
    sub = defaultdict(list)
    for p in items:
        sub[p['title']].append(p)
    for t2, it2 in sub.items():
        if len(it2) > 1:
            for i, p in enumerate(it2):
                p['title'] = f'{t2}-{i + 1}'

# ---- 4. 清理临时字段 ----
for p in arr:
    p.pop('_base', None)

json.dump(arr, open(F, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

cnt = Counter(p['title'] for p in arr)
rest = {t: c for t, c in cnt.items() if c > 1}
print('剩余重名:', len(rest))
for t, c in list(rest.items())[:5]:
    print('  ', t, c)

print('\n新加 8 首:')
for p in arr:
    if p.get('source') == 'wechat_moments':
        print('  ', p['title'], '|', p['date'])

print('\n普通标题示例:')
for p in arr[:6]:
    print('  ', p['title'])
