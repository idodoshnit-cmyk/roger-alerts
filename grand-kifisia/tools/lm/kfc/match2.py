# python3 -I match2.py out.jpg photo.jpg views.json shotsdir prefix [title]
# side-by-side ref|game for every view that has a "crop" box (photo pixels of the 3840x2880 Commons 4102 thumbnail); rows stacked.
import sys, json, os
from PIL import Image, ImageDraw
out, photo, vj, sd, pre = sys.argv[1:6]; title = sys.argv[6] if len(sys.argv) > 6 else ''
P = Image.open(photo).convert('RGB'); sx = P.width / 3840
rows = []
for v in json.load(open(vj)):
    if 'crop' not in v: continue
    g = os.path.join(sd, f"{pre}_{v['name']}.png")
    if not os.path.exists(g): continue
    x0, y0, x1, y1 = [int(c * sx) for c in v['crop']]
    r = P.crop((x0, y0, x1, y1)); G = Image.open(g).convert('RGB')
    H = 560 if (x1 - x0) / (y1 - y0) < 1.8 else 420
    ims = [i.resize((int(i.width * H / i.height), H), Image.LANCZOS) for i in (r, G)]
    row = Image.new('RGB', (ims[0].width + ims[1].width + 8, H + 22), 'white'); d = ImageDraw.Draw(row)
    row.paste(ims[0], (0, 22)); row.paste(ims[1], (ims[0].width + 8, 22))
    d.text((4, 5), f"REFERENCE  Commons 'Kifisia 4102' (C messier, CC BY-SA 4.0)  crop {v['crop']}", fill='black')
    d.text((ims[0].width + 12, 5), f"GAME  same camera (solved from the photo)  view {v['name']}", fill='black')
    rows.append(row)
W = max(r.width for r in rows); top = 26 if title else 0
img = Image.new('RGB', (W, top + sum(r.height + 6 for r in rows)), 'white')
if title: ImageDraw.Draw(img).text((6, 7), title, fill='black')
y = top
for r in rows: img.paste(r, (0, y)); y += r.height + 6
img.save(out, quality=86); print(out, img.size)
