"""Project candidate building boxes (game coords) into Commons 0934 with lm-ralphlauren's calibrated level camera (tools/lm/ralphlauren/calib.json)
python3 -I overlay0934.py photo.jpg out.jpg"""
import json,sys,math,os
from PIL import Image,ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
K=json.load(open(os.path.join(ROOT,'tools/lm/ralphlauren/calib.json')))['0934']
M=json.load(open(os.path.join(ROOT,'gk3/kifisia_map.json')))
def loc(x,z):  # world -> villa local (u,w)
    dx,dz=x-161.5,z-62.8;return 0.9528*dx+0.3035*dz,-0.3035*dx+0.9528*dz
cu,cy,cw=K['C'];yaw=K['yaw'];fx,fy,px,py=K['fx'],K['fy'],K['cx'],K['cy']
f=(math.cos(yaw),math.sin(yaw));r=(-f[1],f[0])
def P(x,y,z):
    u,w=loc(x,z);d=(u-cu,y-cy,w-cw);zc=d[0]*f[0]+d[2]*f[1];xc=d[0]*r[0]+d[2]*r[1]
    if zc<0.5:return None
    return (px+fx*xc/zc,py-fy*d[1]/zc)
def poly(i):
    c=M['buildings'][i][10];return [(c[k]/10,c[k+1]/10) for k in range(0,len(c)-1,2)]
im=Image.open(sys.argv[1]).convert('RGB');d=ImageDraw.Draw(im)
def box(ps,h0,h1,col,w=2):
    for (a,b) in zip(ps,ps[1:]+ps[:1]):
        for (y0,y1) in [(h0,h0),(h1,h1)]:
            A,B=P(a[0],y0,a[1]),P(b[0],y1,b[1])
            if A and B:d.line([A,B],fill=col,width=w)
        A,B=P(a[0],h0,a[1]),P(a[0],h1,a[1])
        if A and B:d.line([A,B],fill=col,width=1)
box(poly(426),0,8.0,(255,40,40),3)      # b426 as the research spec has it: 2 storeys, 8 m
box(poly(427),0,6.2,(40,255,80),3)      # b427 with a 2-storey eave
box(poly(425),0,12.0,(80,160,255),1)    # villa for reference
for (i,col) in [(426,(255,40,40)),(427,(40,255,80))]:
    ps=poly(i);cx=sum(p[0] for p in ps)/len(ps);cz=sum(p[1] for p in ps)/len(ps);q=P(cx,8.5,cz)
    if q:d.text((q[0]+4,q[1]-12),'b%d'%i,fill=col)
im.save(sys.argv[2],quality=90);print(sys.argv[2],im.size)
