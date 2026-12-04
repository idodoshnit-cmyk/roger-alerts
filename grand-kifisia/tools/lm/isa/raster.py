# tiny flat-shaded rasterizer for previewing a merged geometry dump: raster.py in.json out.png yawdeg pitchdeg
import json,sys,numpy as np
from PIL import Image
d=json.load(open(sys.argv[1]));P=np.array(d['p']).reshape(-1,3);C=np.array(d['c']).reshape(-1,3)**(1/2.2)
yaw=np.radians(float(sys.argv[3]));pit=np.radians(float(sys.argv[4]))
c=P.mean(0);Q=P-c
Ry=np.array([[np.cos(yaw),0,np.sin(yaw)],[0,1,0],[-np.sin(yaw),0,np.cos(yaw)]]);Rx=np.array([[1,0,0],[0,np.cos(pit),-np.sin(pit)],[0,np.sin(pit),np.cos(pit)]])
V=Q@Ry.T@Rx.T;W,H=900,500;s=110
img=np.full((H,W,3),200.0);zb=np.full((H,W),1e9);L=np.array([0.4,0.8,0.45]);L/=np.linalg.norm(L)
for i in range(0,len(V),3):
  a,b,cc=V[i],V[i+1],V[i+2];n=np.cross(b-a,cc-a);nl=np.linalg.norm(n)
  if nl<1e-12: continue
  n/=nl;
  wn=np.cross(Q[i+1]-Q[i],Q[i+2]-Q[i]);wn/=np.linalg.norm(wn)
  sh=0.45+0.55*abs(np.dot(wn,L));col=C[i]*sh*255
  pts=np.array([[W/2+v[0]*s,H/2-v[1]*s,v[2]] for v in (a,b,cc)])
  x0,x1=int(max(0,pts[:,0].min())),int(min(W-1,pts[:,0].max()));y0,y1=int(max(0,pts[:,1].min())),int(min(H-1,pts[:,1].max()))
  if x1<x0 or y1<y0: continue
  xs,ys=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
  (ax,ay,az),(bx,by,bz),(cx,cy,cz)=pts
  den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if abs(den)<1e-9: continue
  w1=((by-cy)*(xs-cx)+(cx-bx)*(ys-cy))/den;w2=((cy-ay)*(xs-cx)+(ax-cx)*(ys-cy))/den;w3=1-w1-w2
  m=(w1>=0)&(w2>=0)&(w3>=0);z=-(w1*az+w2*bz+w3*cz)
  sub=zb[y0:y1+1,x0:x1+1];upd=m&(z<sub);sub[upd]=z[upd];img[y0:y1+1,x0:x1+1][upd]=col
Image.fromarray(np.clip(img,0,255).astype('uint8')).save(sys.argv[2])
