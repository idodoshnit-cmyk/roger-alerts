# project map building footprints (ground + roof at levels*3.3m) onto a photo with a camera [x,hAboveTerrain,z,yawDeg,pitchDeg,hfovDeg]
import sys,json,math,os
from PIL import Image,ImageDraw
R=sys.argv[1];photo=sys.argv[2];out=sys.argv[3];cam=[float(v) for v in sys.argv[4].split(',')];sel=set(int(v) for v in sys.argv[5].split(',')) if len(sys.argv)>5 else None
M=json.load(open(R+'/gk3/kifisia_map.json'));T=M['terrain']
def terr(x,z):
    gx=(x-T['x0'])/T['step'];gz=(z-T['z0'])/T['step'];i=max(0,min(T['nx']-2,int(gx)));j=max(0,min(T['nz']-2,int(gz)));fx=min(1,max(0,gx-i));fz=min(1,max(0,gz-j));h=T['h'];n=T['nx']
    return ((h[j*n+i]*(1-fx)+h[j*n+i+1]*fx)*(1-fz)+(h[(j+1)*n+i]*(1-fx)+h[(j+1)*n+i+1]*fx)*fz)/100
im=Image.open(photo).convert('RGB');W,H=im.size;d=ImageDraw.Draw(im)
def proj(p,X):
    cx,ch,cz,yaw,pitch,hfov=p;cy=terr(cx,cz)+ch;f=(W/2)/math.tan(math.radians(hfov/2));ya,pa=math.radians(yaw),math.radians(pitch)
    fwd=(math.sin(ya)*math.cos(pa),math.sin(pa),-math.cos(ya)*math.cos(pa));right=(math.cos(ya),0,math.sin(ya))
    up=(right[1]*fwd[2]-right[2]*fwd[1],right[2]*fwd[0]-right[0]*fwd[2],right[0]*fwd[1]-right[1]*fwd[0])
    if up[1]<0:up=tuple(-u for u in up)
    dx,dy,dz=X[0]-cx,X[1]-cy,X[2]-cz;zc=dx*fwd[0]+dy*fwd[1]+dz*fwd[2]
    if zc<1:return None
    return (W/2+f*(dx*right[0]+dy*right[1]+dz*right[2])/zc,H/2-f*(dx*up[0]+dy*up[1]+dz*up[2])/zc)
def up(c): return [(c[i]/10,c[i+1]/10) for i in range(0,len(c)-1,2)]
cols=[(255,0,0),(0,255,255),(255,255,0),(255,0,255),(0,255,0),(255,128,0)]
for i,b in enumerate(M['buildings']):
    if sel and i not in sel: continue
    ps=up(b[10]);
    if not any(abs(x-cam[0])<220 and abs(z-cam[2])<220 for x,z in ps):continue
    c=cols[i%len(cols)];g=min(terr(x,z) for x,z in ps);hh=float(os.environ.get("HH",b[1]*3.3))
    q=[proj(cam,(x,g,z)) for x,z in ps];r=[proj(cam,(x,g+hh,z)) for x,z in ps]
    if all(q) and len(q)>1:d.line(q+[q[0]],fill=c,width=1)
    if all(r) and len(r)>1:
        d.line(r+[r[0]],fill=c,width=2)
        mx=sum(p[0] for p in r)/len(r);my=sum(p[1] for p in r)/len(r);d.text((mx,my),'b%d'%i,fill=c)
        if sel:
            for k,p in enumerate(r): d.text(p,str(k),fill=(255,255,255))
im.save(out,quality=88)
