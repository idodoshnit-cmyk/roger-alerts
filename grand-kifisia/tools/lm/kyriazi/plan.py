import json,math,sys
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
G=sys.argv[1]; out=sys.argv[2]; x0,x1,z0,z1=[float(v) for v in sys.argv[3].split(',')]
m=json.load(open(G+'/kifisia_map.json'))
fig,ax=plt.subplots(figsize=(12,12*(z1-z0)/(x1-x0)))
def P(c): return [(c[j]/10,c[j+1]/10) for j in range(0,len(c),2)]
from matplotlib.patches import Polygon
for r in m['roads']:
  ps=P(r[8:]); xs=[p[0] for p in ps]; zs=[p[1] for p in ps]
  ax.plot(xs,zs,'-',color='#999',lw=max(1,r[3]*2))
  if r[1]>=0 and len(ps)>1:
    k=len(ps)//2; ax.text(ps[k][0],ps[k][1],m['names'][r[1]],fontsize=7,color='blue',clip_on=True)
own=set(sys.argv[4].split(',')) if len(sys.argv)>4 else set()
for i,b in enumerate(m['buildings']):
  ps=P(b[10]); cx=sum(p[0] for p in ps)/len(ps); cz=sum(p[1] for p in ps)/len(ps)
  if not(x0-30<cx<x1+30 and z0-30<cz<z1+30): continue
  meta=b[11] if len(b)>11 else {}
  ax.add_patch(Polygon(ps,closed=True,fc='#f4c' if str(i) in own else '#ddd',ec='k',lw=0.6,alpha=0.6))
  for e in range(len(ps)):
    a=ps[e];c=ps[(e+1)%len(ps)]; ax.text((a[0]+c[0])/2,(a[1]+c[1])/2,str(e),fontsize=5,color='#a00',clip_on=True)
  ax.text(cx,cz,'b%d\n%sL'%(i,b[1]),fontsize=7,ha='center',clip_on=True)
for p in m['pois']:
  if x0<p.get('fx',p['x'])<x1 and z0<p.get('fz',p['z'])<z1:
    fx,fz=p.get('fx',p['x']),p.get('fz',p['z'])
    ax.plot([p['x'],fx],[p['z'],fz],'g-',lw=0.5); ax.plot(fx,fz,'go',ms=3)
    ax.text(fx,fz,(p['name'] or p['cat'])[:16]+' b%s'%p.get('b'),fontsize=5.5,color='green',clip_on=True)
ax.set_xlim(x0,x1); ax.set_ylim(z1,z0); ax.set_aspect('equal'); ax.grid(alpha=0.3)
plt.savefig(out,dpi=110)
