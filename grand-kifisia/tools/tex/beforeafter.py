#!/usr/bin/env python3
"""Before/after composites for docs/MATERIALS.md: base_<name>.png (first version, procedural atlas) over <prefix>_<name>.png.
usage: beforeafter.py <prefix> name[:basename] ...   -> docs/img/mats/ba_<name>.jpg"""
import sys,os
from PIL import Image,ImageDraw,ImageFont
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S=os.path.join(R,'work','mats','shots');O=os.path.join(R,'docs','img','mats');os.makedirs(O,exist_ok=True)
pre=sys.argv[1]
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
except Exception: F=ImageFont.load_default()
for a in sys.argv[2:]:
    n,b=(a.split(':')+[None])[:2];b=b or n
    A=Image.open(os.path.join(S,'base_'+b+'.png')).convert('RGB');B=Image.open(os.path.join(S,pre+'_'+n+'.png')).convert('RGB').resize(A.size)
    W,H=A.size;C=Image.new('RGB',(W,H*2+6),(20,20,20));C.paste(A,(0,0));C.paste(B,(0,H+6));d=ImageDraw.Draw(C)
    for y,t in((8,'BEFORE (first version)'),(H+14,'AFTER (photo materials, sky, AO, bloom)')):
        d.rectangle([8,y,8+d.textlength(t,font=F)+12,y+30],fill=(0,0,0));d.text((14,y+3),t,font=F,fill=(255,255,255))
    f=os.path.join(O,'ba_'+n+'.jpg');C.save(f,quality=82);print(f)
