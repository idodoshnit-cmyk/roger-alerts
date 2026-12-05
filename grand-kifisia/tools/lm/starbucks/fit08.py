"""fit a level 'photo camera' (C=(x,y,z), yaw, f, cx, cy) to world<->pixel correspondences.
python3 fit08.py corr.json  ; corr.json = {"img":[W,H],"fix":{"y":..}, "pts":[[x,y,z,u,v,w],...] (u or v may be null = only one coordinate)}
prints params + residuals; yaw = direction angle atan2(fz,fx) in degrees (game frame x east, z south)."""
import json,sys,math,random
import numpy as np
C=json.load(open(sys.argv[1]));W,H=C['img'];P=C['pts'];fix=C.get('fix',{})
names=['x','y','z','yaw','f','cx','cy']
def proj(p,X):
    x,y,z,yaw,f,cx,cy=p;a=math.radians(yaw);fx,fz=math.cos(a),math.sin(a);rx,rz=-fz,fx  # right = forward rotated +90 (screen right)
    dx,dy,dz=X[0]-x,X[1]-y,X[2]-z;depth=dx*fx+dz*fz;lat=dx*rx+dz*rz
    if depth<0.1:return None
    return cx+f*lat/depth, cy-f*dy/depth
def res(p):
    r=[]
    for q in P:
        X=q[:3];u,v=q[3],q[4];w=q[5] if len(q)>5 else 1
        pr=proj(p,X)
        if pr is None:r+= [1e3,1e3];continue
        if u is not None:r.append(w*(pr[0]-u))
        if v is not None:r.append(w*(pr[1]-v))
    return np.array(r)
def full(q,free):
    p=list(C['init']);k=0
    for i,n in enumerate(names):
        if n in fix:p[i]=fix[n]
        elif n in free:p[i]=q[k];k+=1
    return p
free=[n for n in names if n not in fix]
best=None
for it in range(60):
    q=np.array([C['init'][names.index(n)] for n in free],float)
    if it:q=q+np.array([{'x':3,'y':0.5,'z':3,'yaw':10,'f':150,'cx':40,'cy':40}[n]*random.uniform(-1,1) for n in free])
    lam=1e-2
    for _ in range(200):
        r=res(full(q,free));J=np.zeros((len(r),len(q)))
        for j in range(len(q)):
            dq=q.copy();dq[j]+=1e-4*max(1,abs(q[j]));J[:,j]=(res(full(dq,free))-r)/(dq[j]-q[j])
        A=J.T@J;g=J.T@r
        try:step=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-9),-g)
        except Exception:break
        q2=q+step;r2=res(full(q2,free))
        if (r2@r2)<(r@r):q=q2;lam*=0.5
        else:lam*=4
        if np.linalg.norm(step)<1e-6:break
    e=float(np.sqrt(np.mean(res(full(q,free))**2)))
    if best is None or e<best[0]:best=(e,full(q,free))
e,p=best;print(json.dumps({'rms':round(e,2),**{n:round(v,3) for n,v in zip(names,p)}}))
for q in P:
    pr=proj(p,q[:3]);print(q[6] if len(q)>6 else '', [round(v,1) for v in pr] if pr else None,'obs',q[3:5])
