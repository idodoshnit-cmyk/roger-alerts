#!/usr/bin/env python3
"""Contact sheet of the C1 checklist viewpoints: c1sheet.py <prefix> [names...] -> docs/img/mats/c1_<prefix>.jpg (2 columns, labelled)."""
import sys,os
from PIL import Image,ImageDraw,ImageFont
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S=os.path.join(R,'work','mats','shots');O=os.path.join(R,'docs','img','mats');os.makedirs(O,exist_ok=True)
pre=sys.argv[1];names=sys.argv[2:] or ['junction','kassaveti','starbucks','platanos','station','alsos']
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
except Exception: F=ImageFont.load_default()
ims=[(n,Image.open(os.path.join(S,pre+'_'+n+'.png')).convert('RGB')) for n in names if os.path.exists(os.path.join(S,pre+'_'+n+'.png'))]
W,H=ims[0][1].size;cols=2;rows=(len(ims)+1)//2
C=Image.new('RGB',(W*cols+6*(cols-1),H*rows+6*(rows-1)),(20,20,20));d=ImageDraw.Draw(C)
for i,(n,im) in enumerate(ims):
    x=(i%cols)*(W+6);y=(i//cols)*(H+6);C.paste(im.resize((W,H)),(x,y))
    d.rectangle([x+6,y+6,x+6+d.textlength(n,font=F)+10,y+32],fill=(0,0,0));d.text((x+11,y+8),n,font=F,fill=(255,255,255))
f=os.path.join(O,'c1_'+pre+'.jpg');C.save(f,quality=85);print(f,C.size)
