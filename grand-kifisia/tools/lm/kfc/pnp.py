# camera pose of the Commons 4102 drone photo from roof-corner correspondences (numpy LM). python3 -I pnp.py
import numpy as np, json, sys
A=np.array([-5.3,-32.9]);P1=np.array([35.9,-18.2]);P3=np.array([-0.8,-45.5])
u=(P1-A)/np.linalg.norm(P1-A);v=np.array([-u[1],u[0]])
if np.dot(P3-A,v)<0:v=-v
Lw=max(np.linalg.norm(P1-A),43);Dw=max(12.8,abs(np.dot(P3-A,v)))
yE=33.5;ov=0.9;pitch=0.42;rise=(Dw/2+ov)*np.tan(pitch)
def W(s,t,y):p=A+u*s+v*t;return [p[0],y,p[1]]
pts=[ (W(-ov,-ov,yE),(2600,1857)), (W(Lw+ov,-ov,yE),(3790,1765)), (W(-ov+Dw/2+ov,Dw/2,yE+rise),(2705,1662)),
      (W(Lw+ov-(Dw/2+ov),Dw/2,yE+rise),(3560,1590)), (W(-ov,Dw+ov,yE),(2425,1668))]
extra=json.loads(sys.argv[1]) if len(sys.argv)>1 else []
for e in extra: pts.append((e[0],tuple(e[1])))
X=np.array([p[0] for p in pts],float);Y=np.array([p[1] for p in pts],float)
cx,cy=1920,1440
def proj(q,X):
  C=q[:3];yaw,pit,rol,F=q[3],q[4],q[5],q[6]
  f=np.array([np.sin(yaw)*np.cos(pit),np.sin(pit),np.cos(yaw)*np.cos(pit)])
  r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);up=np.cross(r,f)
  cr,sr=np.cos(rol),np.sin(rol);r2=cr*r+sr*up;u2=-sr*r+cr*up
  d=X-C;Xc=d@r2;Yc=d@u2;Zc=d@f
  return np.stack([cx+F*Xc/Zc,cy-F*Yc/Zc],1)
def res(q,fixF):
  qq=q.copy();
  if fixF is not None: qq[6]=fixF
  return (proj(qq,X)-Y).ravel()
def solve(q,fixF):
  lam=1e-2
  for it in range(400):
    r=res(q,fixF);J=np.zeros((len(r),7))
    for j in range(7):
      if fixF is not None and j==6: continue
      dq=np.zeros(7);h=1e-4*(1 if j>=3 and j<6 else 1e-2 if j<3 else 1);h=1e-3 if j<3 else (1e-5 if j<6 else 1e-1);dq[j]=h
      J[:,j]=(res(q+dq,fixF)-r)/h
    H=J.T@J;g=J.T@r
    step=np.linalg.solve(H+lam*np.diag(np.diag(H)+1e-9),-g)
    qn=q+step
    if np.sum(res(qn,fixF)**2)<np.sum(r**2): q=qn;lam*=0.5
    else: lam*=4
  return q
best=None
for F in [2132,2414,None]:
  for hgt in [60,90,130]:
    for back in [80,130,200]:
      c=A-v*back+u*20;q0=np.array([c[0],27+hgt,c[1],np.arctan2(v[0],v[1]),-np.arctan2(hgt,back),0.0,F or 2300.0])
      q=solve(q0,F);e=np.sqrt(np.mean(res(q,F)**2))
      if F: q[6]=F
      if best is None or e<best[0]-0.5 or (F is None and e<best[0]): pass
      print('F',F,'h',hgt,'b',back,'rms %.1f'%e,'C',np.round(q[:3],1),'yaw %.1f pitch %.1f roll %.2f F %.0f'%(np.degrees(q[3]),np.degrees(q[4]),np.degrees(q[5]),q[6]))
if __name__=='__main__' and len(sys.argv)<=2:
  for F in [2414,2132,2700]:
    c=A-v*130+u*20;q0=np.array([c[0],117,c[1],np.arctan2(v[0],v[1]),-0.6,0.0,F]);q=solve(q0,F);q[6]=F
    print('F',F,'resid',np.round(proj(q,X)-Y,0).tolist())
    f=np.array([np.sin(q[3])*np.cos(q[4]),np.sin(q[4]),np.cos(q[3])*np.cos(q[4])]);T=q[:3]+f*100
    vf=2*np.degrees(np.arctan(1440/F));print(' cam',np.round(q[:3],2).tolist(),'target',np.round(T,2).tolist(),'vfov %.2f'%vf,'roll %.2f'%np.degrees(q[5]))
def crops(q,boxes,scale=1.0):
  C=q[:3];yaw,pit,rol,F=q[3],q[4],q[5],q[6]
  f=np.array([np.sin(yaw)*np.cos(pit),np.sin(pit),np.cos(yaw)*np.cos(pit)]);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);up=np.cross(r,f)
  out=[]
  for name,(x0,y0,x1,y1) in boxes:
    px,py=(x0+x1)/2,(y0+y1)/2;d=(px-cx)*r-(py-cy)*up+F*f;d/=np.linalg.norm(d);T=C+d*60
    h=y1-y0;w=x1-x0;vf=2*np.degrees(np.arctan(h/2/F));W=int(round(min(1200,900*w/h)));H=int(round(W*h/w))
    out.append({"name":name,"abs":[round(float(a),2) for a in list(C)+list(T)],"fov":round(float(vf),2),"w":W,"h":H,"crop":[x0,y0,x1,y1]})
  return out
