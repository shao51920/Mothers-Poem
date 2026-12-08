# -*- coding: utf-8 -*-
"""为全量 425 首诗生成"诗名+首句"竖排 OG 卡片（1200x630）"""
import json, os, re
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

with open('content/poems-all.json', encoding='utf-8') as f:
    all_poems = json.load(f)
with open('content/poems.json', encoding='utf-8') as f:
    poems = json.load(f)

featured = {p['slug'] for p in poems}
slug_by_tid = {p['tid']: p['slug'] for p in poems if p.get('tid')}

def body_key(s):
    return re.sub(r'[^一-龥]', '', s or '')

body_to_slug = {body_key(p['body']): p['slug'] for p in poems}
anon = 0
for p in all_poems:
    if p.get('slug'):
        continue
    p['slug'] = (slug_by_tid.get(p.get('tid'))
                 or body_to_slug.get(body_key(p.get('body')))
                 or f"p-{p.get('tid') or (anon := anon + 1)}")

# 字体：标题用 FZSTK（方正宋刻本，竖排诗集感），正文用宋体
F_TITLE = 'C:/Windows/Fonts/FZSTK.TTF'
F_BODY = 'C:/Windows/Fonts/simsun.ttc'
F_SEAL = 'C:/Windows/Fonts/simkai.ttf'

def esc(s):
    return s

def clean_title(t):
    """清理标题：去掉 / 说明后缀（平水韵、新韵、题图等）和特殊符号"""
    if not t:
        return t
    t = re.sub(r'[☞★~^]', '', t)
    # 去掉 /xxx 后缀说明（保留主标题）
    t = re.sub(r'/[^/\n]{0,12}$', '', t)
    # 去掉括号注释
    t = re.sub(r'[（(][^）)]{1,12}[）)]', '', t)
    return t.strip()

def first_line(body):
    l = (body or '').split('\n')[0] or ''
    # 去掉行首非中文（藏头标记等）
    l = re.sub(r'^[^一-龥]+', '', l)
    # 去掉 ☞★~^ 等特殊符号
    l = re.sub(r'[☞★~^#>@《》【】]', '', l)
    # 截到第一个句读
    l = re.sub(r'[，。；！？、].*$', '', l)
    # 去掉 / 说明后缀
    l = re.sub(r'/[^，。\n]{0,12}$', '', l)
    return l.strip()

def render(p):
    W, H = 1200, 630
    img = Image.new('RGB', (W, H), (247, 243, 233))
    d = ImageDraw.Draw(img)

    # 右侧淡朱色条
    d.rectangle([1040, 0, 1200, 630], fill=(242, 232, 216))
    d.rectangle([1064, 0, 1200, 630], fill=(236, 220, 198))

    title = clean_title(p.get('title') or '')[:10]
    first = first_line(p.get('body'))

    # 品牌
    f_small = ImageFont.truetype(F_BODY, 26)
    d.text((40, 60), '美珠诗钞', font=f_small, fill=(166, 58, 47))
    # 日期 + 落款
    date = re.sub(r'年|月', '.', (p.get('date') or '')).rstrip('日')
    d.text((40, 500), date, font=f_small, fill=(138, 133, 120))
    d.text((40, 544), '严美珠', font=f_small, fill=(166, 58, 47))
    # 朱印
    d.rectangle([40, 580, 82, 606], fill=(166, 58, 47))
    f_seal = ImageFont.truetype(F_SEAL, 18)
    d.text((61, 586), '美珠', font=f_seal, fill=(247, 243, 233), anchor='ma')

    # 标题竖排（右侧大字，从右往左）
    f_title = ImageFont.truetype(F_TITLE, 66)
    tx = 900
    for c in title:
        d.text((tx, 300), c, font=f_title, fill=(27, 26, 23), anchor='mm')
        tx -= 56

    # 首句竖排（标题左侧小字，从右往左）
    f_first = ImageFont.truetype(F_BODY, 40)
    fx = tx - 60
    for c in first:
        d.text((fx, 300), c, font=f_first, fill=(74, 70, 60), anchor='mm')
        fx -= 44

    out = f'assets/og/{p["slug"]}.jpg'
    img.save(out, 'JPEG', quality=86)

os.makedirs('assets/og', exist_ok=True)
n = 0
for p in all_poems:
    if p['slug'] in featured:
        continue
    render(p)
    n += 1
print('生成 OG 卡:', n, '张')