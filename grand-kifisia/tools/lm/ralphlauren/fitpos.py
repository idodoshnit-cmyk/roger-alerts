# python3 fitpos.py <photo id> : grid over camera positions (u, w; height hc fixed 1.75), at each one fit yaw, fx, fy, cx, cy (level camera) to calib.py's
# point list (+ EXTRA east-wall points for 01); prints the best positions. The facade-only fit is depth-ambiguous; points off the facade plane decide.
import sys,numpy as np
src=open(__file__.replace('fitpos.py','calib.py')).read();ns={'np':np,'json':None,'sys':sys};exec(src[:src.index('def proj')],ns);PH=ns['PH']
EXTRA={'01':[((11.9,6.05,0.0),(742,790)),((11.92,3.35,-1.9),(762,990)),((11.94,3.35,-5.1),(821,1010)),((11.96,3.35,-8.3),(855,1022)),((11.92,7.75,-1.9),(763,690))]}
k=sys.argv[1];ph=PH[k];pts=[q for q in ph['pts'] if q[0]!=(12.58,9.08,0.75)]+EXTRA.get(k,[])
X=np.array([a for a,_ in pts],float);U=np.array([b for _,b in pts],float);W,H=ph['img'];hc=float(sys.argv[2]) if len(sys.argv)>2 else 1.75
def proj(C,q,X):
    yaw,fx,fy,px,py=q;f=np.array([np.cos(yaw),0,np.sin(yaw)]);r=np.array([-f[2],0,f[0]]);d=X-C;zc=d@f
    return np.stack([px+fx*(d@r)/zc,py-fy*d[:,1]/zc],1),zc
def fit(C):
    ctr=np.array([6.0,5.0,-3.0]);v=ctr-C;yaw0=np.arctan2(v[2],v[0]);q=np.array([yaw0,1000.,1000.,W/2,H/2]);lam=1e-2
    def res(q):
        P,zc=proj(C,q,X);return np.concatenate([(P-U).ravel(),[(q[2]/q[1]-1)/0.15*5]]) if (zc>0.3).all() else np.full(2*len(X)+1,1e4)
    for it in range(200):
        r=res(q);J=np.zeros((r.size,5))
        for j in range(5):
            dq=np.zeros(5);h=1e-6*max(1,abs(q[j]));dq[j]=h;J[:,j]=(res(q+dq)-r)/h
        A=J.T@J;g=J.T@r
        try:st=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-9),-g)
        except Exception:break
        qn=q+st
        if res(qn)@res(qn)<r@r:q=qn;lam*=0.4
        else:lam*=4
        if lam>1e8:break
    P,zc=proj(C,q,X);e=np.sqrt(((P-U)**2).sum(1));return q,e
R=[]
U0,U1=(float(a) for a in (sys.argv[3] if len(sys.argv)>3 else '8,24').split(','))
for u in np.arange(U0,U1+0.1,1.0):
    for w in np.arange(4,22.1,1.0):
        C=np.array([u,hc,w]);q,e=fit(C);R.append((e.mean(),u,w,q,e))
R.sort(key=lambda t:t[0])
for m,u,w,q,e in R[:8]:print(f"C=({u:.1f},{hc},{w:.1f}) yaw={np.degrees(q[0]):.1f} fx={q[1]:.0f} fy={q[2]:.0f} c=({q[3]:.0f},{q[4]:.0f}) mean {m:.1f}px max {e.max():.0f}")
