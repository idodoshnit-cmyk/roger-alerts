# python3 -I cmp.py photo3840.jpg views.json prefix out.jpg [names...] : for each view with a crop: photo crop | render | 50% blend, stacked
import sys,json
from PIL import Image,ImageDraw
ph,vj,pre,out=sys.argv[1:5];names=sys.argv[5:]
P=Image.open(ph).convert('RGB');rows=[]
for v in json.load(open(vj)):
  if 'crop' not in v or (names and v['name'] not in names):continue
  try:G=Image.open(f"{pre}_{v['name']}.png").convert('RGB')
  except Exception:continue
  r=P.crop(tuple(v['crop'])).resize(G.size,Image.LANCZOS);b=Image.blend(r,G,0.5)
  H=380;ims=[i.resize((int(i.width*H/i.height),H)) for i in (r,G,b)]
  row=Image.new('RGB',(sum(i.width for i in ims)+12,H),'white');x=0
  for i in ims:row.paste(i,(x,0));x+=i.width+6
  rows.append(row)
W=max(r.width for r in rows);img=Image.new('RGB',(W,sum(r.height+6 for r in rows)),'white');y=0
for r in rows:img.paste(r,(0,y));y+=r.height+6
img.save(out,quality=85);print(out,img.size)
