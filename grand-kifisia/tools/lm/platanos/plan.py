import json,sys
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
R=sys.argv[1]; m=json.load(open(R+'/kifisia_map.json'))
cx,cz,S=float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]); out=sys.argv[5]
own={}
for line in open(sys.argv[6]):
    if ':' in line and ' w' in line:
        k,v=line.split(':',1)
        for w in v.split():
            if w.startswith('w'): own[w.strip(',')]=k.strip()
mine=set(sys.argv[7].split(',')) if len(sys.argv)>7 else set()
fig,ax=plt.subplots(figsize=(14,14))
def up(c): return [(c[i]/10,c[i+1]/10) for i in range(0,len(c)-1,2)]
inb=lambda ps:any(abs(x-cx)<S and abs(z-cz)<S for x,z in ps)
for a in m['areas']:
    for ring in a[1][:1]:
        ps=up(ring)
        if inb(ps): ax.fill([p[0] for p in ps],[p[1] for p in ps],color='#cfc' if a[0] in('park','garden','grass') else '#eed',alpha=.5,zorder=0); ax.text(ps[0][0],ps[0][1],a[0],fontsize=6,color='g')
for s in m.get('sidewalks',[]):
    ps=up(s[0])
    if inb(ps): ax.fill([p[0] for p in ps],[p[1] for p in ps],color='#e4e4e4',zorder=0)
for r in m['roads']:
    ps=up(r[8:]); xs=[p[0] for p in ps]; zs=[p[1] for p in ps]
    if inb(ps):
        ax.plot(xs,zs,'-',color='#999',lw=1,zorder=1)
        ax.text(xs[len(xs)//2],zs[len(zs)//2],(m['names'][r[1]] if r[1]>=0 else '')+f' t{r[0]} w{r[3]}',fontsize=6,color='blue')
for i,b in enumerate(m['buildings']):
    ps=up(b[10])
    if inb(ps):
        bid=(b[11] or {}).get('id','?') if len(b)>11 and isinstance(b[11],dict) else '?'
        o=own.get(bid); col='#f88' if bid in mine else ('#ccc' if o else '#fff')
        ax.fill([p[0] for p in ps],[p[1] for p in ps],color=col,ec='k',lw=.6,zorder=2)
        mx=sum(p[0] for p in ps)/len(ps); mz=sum(p[1] for p in ps)/len(ps)
        ax.text(mx,mz,f'b{i} {bid}\nL{b[1]} {o or ""}',fontsize=6,zorder=5,ha='center')
for p in m['pois']:
    x,z=p['x'],p['z']
    if abs(x-cx)<S and abs(z-cz)<S:
        ax.plot(x,z,'m.',ms=4); ax.text(x,z,p.get('name','')+(f" b{p.get('b')}" if p.get('b') is not None else ''),fontsize=5,color='m')
        if 'door' in p: ax.plot(p['door'][0],p['door'][1],'rx',ms=3)
for k,v in m['key'].items():
    if abs(v[0]-cx)<S and abs(v[1]-cz)<S: ax.plot(v[0],v[1],'r*'); ax.text(v[0],v[1],k,color='r')
ax.set_xlim(cx-S,cx+S); ax.set_ylim(cz+S,cz-S); ax.set_aspect('equal'); ax.grid(alpha=.3)
plt.savefig(out,dpi=80,bbox_inches='tight')
