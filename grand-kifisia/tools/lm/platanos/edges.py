import sys,json,math,os
from PIL import Image,ImageDraw
sys.argv=[sys.argv[0]]+sys.argv[1:]
R=sys.argv[1];photo=sys.argv[2];out=sys.argv[3];cam=[float(v) for v in sys.argv[4].split(',')];bi=int(sys.argv[5]);H=float(sys.argv[6]);crop=[int(v) for v in sys.argv[7].split(',')]
M=json.load(open(R+'/gk3/kifisia_map.json'));T=M['terrain']
def terr(x,z):
    gx=(x-T['x0'])/T['step'];gz=(z-T['z0'])/T['step'];i=max(0,min(T['nx']-2,int(gx)));j=max(0,min(T['nz']-2,int(gz)));fx=min(1,max(0,gx-i));fz=min(1,max(0,gz-j));h=T['h'];n=T['nx']
    return ((h[j*n+i]*(1-fx)+h[j*n+i+1]*fx)*(1-fz)+(h[(j+1)*n+i]*(1-fx)+h[(j+1)*n+i+1]*fx)*fz)/100
im=Image.open(photo).convert('RGB');W,Hh=im.size;d=ImageDraw.Draw(im)
def proj(p,X):
    cx,ch,cz,yaw,pitch,hfov=p;cy=terr(cx,cz)+ch;f=(W/2)/math.tan(math.radians(hfov/2));ya,pa=math.radians(yaw),math.radians(pitch)
    fwd=(math.sin(ya)*math.cos(pa),math.sin(pa),-math.cos(ya)*math.cos(pa));right=(math.cos(ya),0,math.sin(ya))
    up=(right[1]*fwd[2]-right[2]*fwd[1],right[2]*fwd[0]-right[0]*fwd[2],right[0]*fwd[1]-right[1]*fwd[0])
    if up[1]<0:up=tuple(-u for u in up)
    dx,dy,dz=X[0]-cx,X[1]-cy,X[2]-cz;zc=dx*fwd[0]+dy*fwd[1]+dz*fwd[2]
    if zc<1:return None
    return (W/2+f*(dx*right[0]+dy*right[1]+dz*right[2])/zc,Hh/2-f*(dx*up[0]+dy*up[1]+dz*up[2])/zc)
c=M['buildings'][bi][10];ps=[(c[i]/10,c[i+1]/10) for i in range(0,len(c)-1,2)]
A=sum(ps[i][0]*ps[(i+1)%len(ps)][1]-ps[(i+1)%len(ps)][0]*ps[i][1] for i in range(len(ps)))/2
g=min(terr(x,z) for x,z in ps)
for k in range(len(ps)):
    a=ps[k];b=ps[(k+1)%len(ps)];dx,dz=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dz);n=(dz/L,-dx/L) if A>0 else (-dz/L,dx/L)
    q=[proj(cam,(a[0],g,a[1])),proj(cam,(b[0],g,b[1])),proj(cam,(b[0],g+H,b[1])),proj(cam,(a[0],g+H,a[1]))]
    if all(q):
        d.polygon(q,outline=(255,0,0) if k%2 else (0,255,255))
        m=proj(cam,((a[0]+b[0])/2,g+H/2,(a[1]+b[1])/2));d.text(m,'e%d'%k,fill=(255,255,0))
    print('e%d n=(%.2f,%.2f) L=%.1f'%(k,n[0],n[1],L))
print('signed area',A)
im.crop(crop).save(out,quality=88)
