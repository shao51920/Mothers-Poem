import json, sys, io, re, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

with open('content/poems-all.json', encoding='utf-8') as f:
    allp = json.load(f)
with open('content/poems.json', encoding='utf-8') as f:
    poems = json.load(f)

featured = {p['slug'] for p in poems}
slug_by_tid = {p['tid']: p['slug'] for p in poems if p.get('tid')}

def body_key(s):
    return re.sub(r'[^一-龥]', '', s or '')
body_to_slug = {body_key(p['body']): p['slug'] for p in poems}
anon = 0
for p in allp:
    if 'slug' not in p or not p['slug']:
        p['slug'] = slug_by_tid.get(p.get('tid')) or body_to_slug.get(body_key(p.get('body'))) or f"p-{p.get('tid') or (anon := anon + 1)}"

def clean_title(t):
    t = re.sub(r'[☞★~^]', '', t or '')
    t = re.sub(r'/[^/\n]{0,12}$', '', t)
    t = re.sub(r'[（(][^）)]{1,12}[）)]', '', t)
    return t.strip()

def first_line(body):
    l = (body or '').split('\n')[0] or ''
    l = re.sub(r'^[^一-龥]*', '', l)
    l = re.sub(r'[，。；！？、].*$', '', l)
    l = re.sub(r'/[^，。\n]{0,12}$', '', l)
    return l

# og3-1 对应哪首？og/ 文件第一个的 slug
og_files = sorted(f for f in os.listdir('assets/og') if f.endswith('.jpg'))
print('og 前3文件:', og_files[:3])
target = og_files[0].replace('.jpg', '')
p = next((x for x in allp if x['slug'] == target), None)
if p:
    print(f"第一张卡: slug={target}")
    print(f"  标题(clean)='{clean_title(p.get('title'))}'")
    print(f"  首句(clean)='{first_line(p.get('body'))}'")
    print(f"  原始标题='{p.get('title')}'")
    print(f"  原文首行='{(p.get('body') or '').splitlines()[0]}'")