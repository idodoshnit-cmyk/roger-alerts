# Dump each owned building's edges: length, outward normal, nearest named road within 16 m in front, party-wall test, POIs per edge.
import json,math,sys
R=sys.argv[1];ids=[int(x) for x in sys.argv[2].split(',')]
m=json.load(open(R+'/gk3/kifisia_map.json'));names=m['names']
roads=[(names[r[1]] if r[1]>=0 else '#%d'%r[0],[(r[i]/10,r[i+1]/10) for i in range(8,len(r),2)]) for r in m['roads']]
B=[[(b[10][j]/10,b[10][j+1]/10) for j in range(0,len(b[10]),2)] for b in m['buildings']]
def pip(ps,x,z):
  c=False;n=len(ps)
  for i in range(n):
    a=ps[i];b=ps[i-1]
    if (a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]: c=not c
  return c
def area(ps):return sum(ps[i][0]*ps[(i+1)%len(ps)][1]-ps[(i+1)%len(ps)][0]*ps[i][1] for i in range(len(ps)))/2
def dseg(p,a,b):
  dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz;t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L)) if L else 0
  return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)
for bi in ids:
  ps=B[bi];n=len(ps);sg=1 if area(ps)>0 else -1;b=m['buildings'][bi]
  print('=== b%d %s lev%d n=%d area=%.0f'%(bi,b[11]['id'],b[1],n,abs(area(ps))))
  pois={}
  for p in m['pois']:
    if p.get('b')==bi: pois.setdefault(p.get('e'),[]).append('%s%s@%.2f'%(p['name'][:14],'' if p.get('bay')=='shop' else '('+p.get('bay','')[:3]+')',p.get('t',0)))
  for i in range(n):
    a=ps[i];c=ps[(i+1)%n];dx,dz=c[0]-a[0],c[1]-a[1];L=math.hypot(dx,dz)
    if L<0.05: continue
    ux,uz=dx/L,dz/L;nx,nz=(uz,-ux) if sg>0 else (-uz,ux)
    mid=((a[0]+c[0])/2,(a[1]+c[1])/2)
    party=all(any(pip(B[j],a[0]+ux*L*t+nx*0.7,a[1]+uz*L*t+nz*0.7) for j in range(len(B)) if j!=bi and abs(B[j][0][0]-a[0])<80 and abs(B[j][0][1]-a[1])<80) for t in (0.25,0.5,0.75))
    best=None
    for nm,pl in roads:
      for k in range(len(pl)-1):
        for dd in (2,5,8,11,14,17):
          q=(mid[0]+nx*dd,mid[1]+nz*dd)
          if dseg(q,pl[k],pl[k+1])<2.5:
            if best is None or dd<best[1]: best=(nm,dd)
            break
    print('  e%-2d L=%5.1f n=(%5.2f,%5.2f) %s %-18s %s'%(i,L,nx,nz,'PARTY' if party else '     ',('%s@%d'%best) if best else '-',' | '.join(pois.get(i,[]))))
