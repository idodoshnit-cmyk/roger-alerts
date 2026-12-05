# side-by-side match image for MASTER_CHECKLIST B1: reference photo | game screenshot from the same (solved) viewpoint
# usage: python3 -I match.py ref.jpg game.png out.jpg "title" "ref caption" "game caption"
import sys
from PIL import Image, ImageDraw, ImageFont
ref, game, out, title, rc, gc = sys.argv[1:7]
H = 720
def load(p):
    im = Image.open(p).convert('RGB'); return im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
a, b = load(ref), load(game)
pad, top = 12, 54
W = a.width + b.width + pad * 3
c = Image.new('RGB', (W, H + top + pad), (24, 24, 26))
c.paste(a, (pad, top)); c.paste(b, (pad * 2 + a.width, top))
d = ImageDraw.Draw(c)
try:
    f1 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18); f2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except Exception:
    f1 = f2 = ImageFont.load_default()
d.text((pad, 6), title, fill=(240, 240, 240), font=f1)
d.text((pad, 32), rc, fill=(200, 200, 200), font=f2)
d.text((pad * 2 + a.width, 32), gc, fill=(200, 200, 200), font=f2)
c.save(out, quality=86)
print(out, c.size)
