#!/usr/bin/env python3
"""side-by-side reference photo | game screenshot (same height), captions under each. Usage: compose.py ref.jpg game.png out.jpg 'ref caption' 'game caption'"""
import sys
from PIL import Image, ImageDraw, ImageFont
ref,game,out,c1,c2=sys.argv[1:6]
H=720
a=Image.open(ref).convert('RGB');b=Image.open(game).convert('RGB')
a=a.resize((int(a.width*H/a.height),H));b=b.resize((int(b.width*H/b.height),H))
W=a.width+b.width+12;im=Image.new('RGB',(W,H+44),(20,20,20));im.paste(a,(0,0));im.paste(b,(a.width+12,0))
d=ImageDraw.Draw(im)
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
except Exception: f=ImageFont.load_default()
d.text((8,H+6),'REAL: '+c1,fill=(255,255,255),font=f);d.text((a.width+20,H+6),'GAME: '+c2,fill=(255,230,120),font=f)
im.save(out,quality=85)
