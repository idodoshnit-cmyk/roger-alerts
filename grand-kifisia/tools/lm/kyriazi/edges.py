import json,math,sys
G=sys.argv[1]; ids=sys.argv[2].split(',')
m=json.load(open(G+'/kifisia_map.json'))
B=m['buildings']
def P(c): return [(c[j]/10,c[j+1]/10) for j in range(0,len(c),2)]
polys=[P(b[10]) for b in B]
def pip(ps,x,z):
  c=False;n=len(ps);j=n-1
  for i in range(n):
    xi,zi=ps[i];xj,zj=ps[j]
    if ((zi>z)!=(zj>z)) and (x<(xj-xi)*(z-zi)/(zj-zi)+xi): c=not c
    j=i
  return c
def area(ps): return sum(ps[i][0]*ps[(i+1)%len(ps)][1]-ps[(i+1)%len(ps)][0]*ps[i][1] for i in range(len(ps)))/2
for bi in [int(x) for x in ids]:
  b=B[bi]; ps=polys[bi]; sg=1 if area(ps)>0 else -1; meta=b[11] if len(b)>11 else {}
  print('b%d %s lv=%s h=%s sg=%d n=%d'%(bi,meta.get('id'),b[1],b[0],sg,len(ps)), 'shops',[ (s[0],s[1],s[2],s[7]) for s in (meta.get('shops') or b[8])])
  for i in range(len(ps)):
    a=ps[i];c=ps[(i+1)%len(ps)];dx,dz=c[0]-a[0],c[1]-a[1];L=math.hypot(dx,dz)
    if L<0.05: continue
    ux,uz=dx/L,dz/L; nx,nz=(uz,-ux) if sg>0 else (-uz,ux)
    # party test
    party=0
    for t in (0.25,0.5,0.75):
      px,pz=a[0]+ux*L*t+nx*0.7,a[1]+uz*L*t+nz*0.7
      if any(pip(q,px,pz) for k,q in enumerate(polys) if k!=bi and abs(q[0][0]-px)<80 and abs(q[0][1]-pz)<80): party+=1
    face=math.degrees(math.atan2(nx,-nz))%360  # compass bearing of outward normal (0=N,90=E)
    pp=[(p['name'][:22],round(p['t']*L,1),p.get('w')) for p in m['pois'] if p.get('b')==bi and p.get('e')==i]
    print('  e%d L=%.1f a=(%.1f,%.1f) c=(%.1f,%.1f) faces=%3.0f %s %s'%(i,L,a[0],a[1],c[0],c[1],face,'PARTY' if party==3 else ('part%d'%party if party else ''),pp))
