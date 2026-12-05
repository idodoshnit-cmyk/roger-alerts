# side-by-side match image: reference | game, same height, captions on top.
# usage: python3 sbs.py REF GAME OUT "ref caption" "game caption" [gx0,gy0,gx1,gy1 crop of the game shot] [H=600]
import sys
from PIL import Image,ImageDraw
ref,game,out,rc,gc=sys.argv[1:6];crop=sys.argv[6] if len(sys.argv)>6 and sys.argv[6]!='-' else None;Hh=int(sys.argv[7]) if len(sys.argv)>7 else 600
a=Image.open(ref).convert('RGB');b=Image.open(game).convert('RGB')
if crop:b=b.crop(tuple(int(v) for v in crop.split(',')))
a=a.resize((round(a.width*Hh/a.height),Hh),Image.LANCZOS);b=b.resize((round(b.width*Hh/b.height),Hh),Image.LANCZOS)
o=Image.new('RGB',(a.width+b.width+10,Hh+30),(18,18,18));o.paste(a,(0,30));o.paste(b,(a.width+10,30))
d=ImageDraw.Draw(o);d.text((8,9),rc,fill=(255,255,255));d.text((a.width+18,9),gc,fill=(255,255,255));o.save(out,quality=88);print(out,o.size)
