import json, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
with open('content/poems-all.json', encoding='utf-8') as f:
    allp = json.load(f)

p = allp[0]
print('p0 title:', repr(p.get('title')))
print('p0 body:', repr((p.get('body') or '')[:60]))

# 检查 FZSTK 字体是否有这些字形
from PIL import ImageFont
f = ImageFont.truetype('C:/Windows/Fonts/FZSTK.TTF', 66)
for c in p.get('title', '')[:4]:
    try:
        bbox = f.getbbox(c)
        print(f'  FZSTK [{c}] bbox={bbox} 宽={bbox[2]-bbox[0] if bbox else 0}')
    except Exception as e:
        print(f'  FZSTK [{c}] 异常: {e}')

# 用宋体对比
f2 = ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', 66)
for c in p.get('title', '')[:4]:
    bbox = f2.getbbox(c)
    print(f'  SimSun [{c}] bbox={bbox} 宽={bbox[2]-bbox[0] if bbox else 0}')

# 渲染测试：把 title 前4字画到图上，人工判断
from PIL import Image, ImageDraw
img = Image.new('RGB', (300, 200), (247, 243, 233))
d = ImageDraw.Draw(img)
y = 60
for c in p.get('title', '')[:4]:
    d.text((30, y), c, font=f, fill=(27,26,23))
    y += 30
img.save('shots4/font-test.png')
print('渲染测试图已保存 shots4/font-test.png')