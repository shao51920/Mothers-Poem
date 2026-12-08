import json, re, io, sys
from collections import defaultdict, Counter

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

F = 'content/poems-all.json'
arr = json.load(open(F, encoding='utf-8'))
print('原始诗数:', len(arr))

def norm(s):
    """去掉所有标点、括号、空格后比较"""
    return re.sub(r'[，。；！？、\s·\/;:.…—－\-（）()【】《》]', '', s or '')

# ---- 1. 删除正文首行重复标题（含带括号标注的变体）----
removed = 0
for p in arr:
    lines = p['body'].split('\n')
    while len(lines) > 1:
        first = lines[0].strip()
        if not first:
            lines = lines[1:]
            continue
        # 首行归一化后 与 标题 或 标题+任意后缀 相同 → 视为重复
        nf = norm(first)
        nt = norm(p['title'])
        if nf and nt and (nf == nt or nf.startswith(nt) and len(nf) - len(nt) <= 6):
            print('  删首行:', p['title'], '←', repr(first))
            lines = lines[1:]
            removed += 1
        else:
            break
    p['body'] = '\n'.join(lines).strip()
    p['lines'] = [p['title']] + [l for l in p['body'].split('\n')]
    p['verses'] = len([l for l in p['body'].split('\n') if l.strip()])

print('删除重复首行:', removed, '处')

# ---- 2. 标题格式统一：之一/之二在前，日期在后，无括号 ----
def reformat(title):
    t = title.strip()
    # 已经是「X之一」「X之二」形式 → 不动
    m = re.match(r'^(.+?)之([一二三四五六七八九十])$', t)
    if m:
        return t
    # 「X（9.19）」→「X 9.19」
    m = re.match(r'^(.+?)（([\d.]+)）$', t)
    if m:
        return f'{m.group(1)} {m.group(2)}'
    # 「X（9.19）之一」→「X之一 9.19」
    m = re.match(r'^(.+?)（([\d.]+)）之([一二三四五六七八九十])$', t)
    if m:
        return f'{m.group(1)}之{m.group(3)} {m.group(2)}'
    # 「X（二〇一八）」→「X二〇一八」
    m = re.match(r'^(.+?)（([^）]*)）$', t)
    if m:
        inner = m.group(2)
        if re.search(r'二〇|20\d{2}', inner):
            return f'{m.group(1)}{inner}'
        return f'{m.group(1)} {inner}'
    return t

changed = 0
for p in arr:
    old = p['title']
    new = reformat(old)
    if new != old:
        p['title'] = new
        changed += 1
print('标题格式调整:', changed, '处')

# ---- 3. 重名处理（可能因格式调整产生新重名）----
g = defaultdict(list)
for p in arr:
    g[p['title']].append(p)
for title, items in g.items():
    if len(items) == 1:
        continue
    items.sort(key=lambda x: x.get('ts', 0))
    # 加日期
    for p in items:
        m = re.match(r'\d{4}年(\d{2})月(\d{2})日', p['date'])
        if m:
            p['title'] = f'{title} {int(m.group(1))}.{int(m.group(2))}'
    # 仍重名 → 之一/之二
    sub = defaultdict(list)
    for p in items:
        sub[p['title']].append(p)
    for t2, it2 in sub.items():
        if len(it2) > 1:
            CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
            for i, p in enumerate(it2):
                p['title'] = f'{t2}之{CN[i]}'

json.dump(arr, open(F, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

cnt = Counter(p['title'] for p in arr)
print('\n总诗数:', len(arr))
print('剩余重名:', len([1 for c in cnt.values() if c > 1]))
print('含括号标题:', len([1 for p in arr if '（' in p['title'] or '(' in p['title']]))
print('\n标题示例:')
for p in arr[:12]:
    print(f'   {p["title"]!r}')
print('\n带日期/之一 的示例:')
shown = 0
for p in arr:
    if '之一' in p['title'] or re.search(r'\d+\.\d+$', p['title']):
        print(f'   {p["title"]!r}')
        shown += 1
        if shown >= 12:
            break
