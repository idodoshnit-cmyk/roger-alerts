import sys,json
from PIL import Image,ImageDraw
R=sys.argv[1];x0,z0,x1,z1=map(float,sys.argv[2:6]);out=sys.argv[6];bl=[int(v) for v in sys.argv[7].split(',')];K=int(sys.argv[8]) if len(sys.argv)>8 else 12
im=Image.open(R+'/work/research-arch/ortho/core.jpg')
c=im.crop((int((x0+150)*4),int((z0+150)*4),int((x1+150)*4),int((z1+150)*4))).resize((int((x1-x0)*K),int((z1-z0)*K)),Image.LANCZOS)
d=ImageDraw.Draw(c);m=json.load(open(R+'/gk3/kifisia_map.json'))
for bi in bl:
  b=m['buildings'][bi][10];ps=[(b[i]/10,b[i+1]/10) for i in range(0,len(b),2)]
  q=[((x-x0)*K,(z-z0)*K) for x,z in ps];d.line(q+[q[0]],fill=(255,255,0),width=1)
  for k,p in enumerate(q): d.text(p,str(k),fill=(255,0,0))
  d.text((sum(p[0] for p in q)/len(q),sum(p[1] for p in q)/len(q)),'b%d'%bi,fill=(0,255,255))
c.save(out)
