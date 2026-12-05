# Top-down plan of the Kolokotroni block: OSM footprints (edge numbers), roads, MAP.pois (b, name), ref camera points.
import json,sys,math
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
R=sys.argv[1]; out=sys.argv[2]; x0,x1,z0,z1=[float(v) for v in sys.argv[3].split(',')] if len(sys.argv)>3 else (140,420,-70,70)
m=json.load(open(R+'/gk3/kifisia_map.json'))
fig,ax=plt.subplots(figsize=(22,22*(z1-z0)/(x1-x0)+1))
for r in m['roads']:
  xs=[v/10 for v in r[8::2]];zs=[v/10 for v in r[9::2]]
  ax.plot(xs,zs,'-',color='#999',lw=max(1,r[3]*2))
for sw in m['sidewalks']:
  for ring in sw:
    ps=[(ring[j]/10,ring[j+1]/10) for j in range(0,len(ring),2)]
    if ps: ax.fill([p[0] for p in ps],[p[1] for p in ps],color='#f3d9c8',alpha=.5,lw=0)
for i,b in enumerate(m['buildings']):
  c=b[10];ps=[(c[j]/10,c[j+1]/10) for j in range(0,len(c),2)]
  cx=sum(p[0] for p in ps)/len(ps);cz=sum(p[1] for p in ps)/len(ps)
  if not(x0-30<cx<x1+30 and z0-30<cz<z1+30):continue
  ax.fill([p[0] for p in ps],[p[1] for p in ps],color='#cdd',ec='k',lw=.6)
  ax.text(cx,cz,'b%d\nL%d'%(i,b[1]),fontsize=8,ha='center',color='b')
  for e in range(len(ps)):
    a=ps[e];q=ps[(e+1)%len(ps)];L=math.hypot(q[0]-a[0],q[1]-a[1])
    if L>2.5: ax.text((a[0]+q[0])/2,(a[1]+q[1])/2,str(e),fontsize=6,color='r')
for p in m['pois']:
  if x0<p.get('fx',p['x'])<x1 and z0<p.get('fz',p['z'])<z1 and p.get('b') is not None:
    fx,fz=p.get('fx',p['x']),p.get('fz',p['z'])
    ax.plot([p['x'],fx],[p['z'],fz],'-',color='g',lw=.5);ax.plot(fx,fz,'go',ms=3)
    ax.text(fx,fz,' %s'%(p['name'][:16]),fontsize=5.5,color='darkgreen',rotation=20)
ax.set_xlim(x0,x1);ax.set_ylim(z1,z0);ax.set_aspect('equal');ax.grid(alpha=.3)
plt.savefig(out,dpi=70,bbox_inches='tight')
