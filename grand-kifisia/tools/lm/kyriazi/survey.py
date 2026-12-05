import json,math,sys
G=sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad/gk3'
m=json.load(open(G+'/kifisia_map.json'))
names=m['names']
K=[i for i,n in enumerate(names) if n=='Κυριαζή'][0]
line=[]
for r in m['roads']:
  if r[1]==K:
    c=r[8:]; line=[(c[i]/10,c[i+1]/10) for i in range(0,len(c),2)]
def segd(p,a,b):
  ax,az=a;bx,bz=b;dx,dz=bx-ax,bz-az;L2=dx*dx+dz*dz
  t=max(0,min(1,((p[0]-ax)*dx+(p[1]-az)*dz)/L2)) if L2 else 0
  qx,qz=ax+t*dx,az+t*dz; return math.hypot(p[0]-qx,p[1]-qz),(qx,qz),t
def near(p):
  best=(1e9,None,0,0)
  acc=0
  for i in range(len(line)-1):
    d,q,t=segd(p,line[i],line[i+1]); L=math.dist(line[i],line[i+1])
    if d<best[0]:
      a,b=line[i],line[i+1]; cross=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
      best=(d,q,acc+t*L,'E' if cross<0 else 'W')
    acc+=L
  return best
B=m['buildings']
out=[]
for i,b in enumerate(B):
  c=b[10]; ps=[(c[j]/10,c[j+1]/10) for j in range(0,len(c),2)]
  # edge midpoints
  best=None
  for e in range(len(ps)):
    a=ps[e];bb=ps[(e+1)%len(ps)]
    mid=((a[0]+bb[0])/2,(a[1]+bb[1])/2)
    n=near(mid)
    if best is None or n[0]<best[0][0]: best=(n,e,math.dist(a,bb))
  if best[0][0]<14:
    meta=b[11] if len(b)>11 else {}
    out.append((best[0][2],i,best[0][3],round(best[0][0],1),best[1],round(best[2],1),meta.get('id'),b[1],b[0],b[9],meta.get('street'),meta.get('number'),[s[2] for s in (meta.get('shops') or b[8])],[round(x,1) for x in b[6][:2]]))
out.sort()
for o in out: print(o)
