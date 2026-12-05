# lm-levidou: edge table of my buildings: outward normal, facing street (nearest road centreline hit along the normal), terrain
import json,math,sys
ROOT=sys.argv[1] if len(sys.argv)>1 else '.'
m=json.load(open(ROOT+'/gk3/kifisia_map.json'))
names=m['names']
def unp(c): return [(c[i]/10,c[i+1]/10) for i in range(0,len(c),2)]
roads=[]
for r in m['roads']:
  pts=unp(r[8:]);roads.append((names[r[1]] if r[1]>=0 else '?',r[3],pts))
def seghit(p,d,a,b):
  # ray p+t*d vs segment a-b
  ex,ez=b[0]-a[0],b[1]-a[1];den=d[0]*ez-d[1]*ex
  if abs(den)<1e-9: return None
  t=((a[0]-p[0])*ez-(a[1]-p[1])*ex)/den; u=((a[0]-p[0])*d[1]-(a[1]-p[1])*d[0])/den
  if t>0 and 0<=u<=1: return t
  return None
T=m['terrain']
def terr(x,z):
  fx=(x-T['x0'])/T['step'];fz=(z-T['z0'])/T['step'];i=int(math.floor(fx));j=int(math.floor(fz));tx=fx-i;tz=fz-j;nx=T['nx']
  h=T['h'];g=lambda a,b:h[b*nx+a]/100
  return (g(i,j)*(1-tx)+g(i+1,j)*tx)*(1-tz)+(g(i,j+1)*(1-tx)+g(i+1,j+1)*tx)*tz
for bi in [int(a) for a in sys.argv[2:]]:
  b=m['buildings'][bi];ps=unp(b[10]);n=len(ps)
  A=sum(ps[i][0]*ps[(i+1)%n][1]-ps[(i+1)%n][0]*ps[i][1] for i in range(n))/2;sg=1 if A>0 else -1
  print('== b%d %s sg=%d area=%.0f'%(bi,b[11]['id'],sg,abs(A)))
  for i in range(n):
    a=ps[i];c=ps[(i+1)%n];L=math.hypot(c[0]-a[0],c[1]-a[1]);ux,uz=(c[0]-a[0])/L,(c[1]-a[1])/L
    nx,nz=(uz,-ux) if sg>0 else (-uz,ux)
    mid=((a[0]+c[0])/2,(a[1]+c[1])/2);best=(99,'-')
    for nm,w,pts in roads:
      for k in range(len(pts)-1):
        t=seghit(mid,(nx,nz),pts[k],pts[k+1])
        if t is not None and t<best[0]: best=(t,nm)
    print('  e%d L=%5.1f n=(%5.2f,%5.2f) faces %-14s at %4.1f m  terr a=%.2f mid=%.2f c=%.2f'%(i,L,nx,nz,best[1],best[0],terr(a[0]+nx*0.6,a[1]+nz*0.6),terr(mid[0]+nx*0.6,mid[1]+nz*0.6),terr(c[0]+nx*.6,c[1]+nz*.6)))
