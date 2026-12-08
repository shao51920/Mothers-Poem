import json, re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
with open('content/poems-all.json', encoding='utf-8') as f:
    allp = json.load(f)
weird = [p for p in allp if re.search(r'[☞★~\^【】\[\]《》<>|/\\]', (p.get('title') or ''))]
print('标题含特殊符号:', len(weird))
for p in weird[:15]:
    first = p.get('body', '').splitlines()[0][:18] if p.get('body') else ''
    print(f'  "{p["title"]}" | 首句: {first}')
paren = [p for p in allp if '（' in (p.get('title') or '') or '(' in (p.get('title') or '')]
print('标题含括号:', len(paren))
for p in paren[:10]:
    print(f'  "{p["title"]}"')