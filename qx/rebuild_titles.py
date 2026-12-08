import json, re, io, sys
from collections import defaultdict, Counter

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# 从干净备份开始（433 首，标题已是纯主体无年份前缀）
arr = json.load(open('content/poems-all.json.bak2', encoding='utf-8'))
print('基线诗数:', len(arr))

CN = {'0': '〇', '1': '一', '2': '二', '3': '三', '4': '四',
      '5': '五', '6': '六', '7': '七', '8': '八', '9': '九'}

def cn_year(y):
    return ''.join(CN[c] for c in y)

# ---- 1. 基线标题里若自带中文年份前缀，先剥掉 ----
for p in arr:
    t = p['title']
    while True:
        n = re.sub(r'^二[〇一三四五六七八九]{3}', '', t)
        if n == t:
            break
        t = n
    p['_base'] = t.strip()

# ---- 2. 统一加「二〇二六」式年份前缀 ----
for p in arr:
    p['title'] = cn_year(p['date'][:4]) + p['_base']
    del p['_base']

# ---- 3. 重名处理：加月日，仍重名再加序号 ----
def dedup(arr):
    groups = defaultdict(list)
    for p in arr:
        groups[p['title']].append(p)
    for title, items in groups.items():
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
                for i, p in enumerate(it2):
                    p['title'] = f'{t2}-{i + 1}'

dedup(arr)

cnt = Counter(p['title'] for p in arr)
print('去重后剩余重名:', len([1 for c in cnt.values() if c > 1]))
print('\n示例:')
for p in arr[:8]:
    print('  ', p['title'], '|', p['date'])

json.dump(arr, open('content/poems-all.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('\n已写入 poems-all.json（433 首，暂未含微信 8 首）')
