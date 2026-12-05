# top-down site plot around Agios Dimitrios from kif.osm + kifisia_map.json (for lm-church research)
import json, sys, xml.etree.ElementTree as ET
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
ROOT=sys.argv[1]; OUT=sys.argv[2]
r=ET.parse(ROOT+'/kif.osm').getroot()
nodes={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in r.iter('node')}
def xy(lat,lon): return ((lon-23.8125)*87716, -(lat-38.0727)*110998)
C=(-20,295); R=float(sys.argv[3]) if len(sys.argv)>3 else 45
fig,ax=plt.subplots(figsize=(12,12))
for el in r.findall('way'):
    tg={t.get('k'):t.get('v') for t in el.findall('tag')}
    ps=[xy(*nodes[nd.get('ref')]) for nd in el.findall('nd') if nd.get('ref') in nodes]
    if not ps or min(abs(p[0]-C[0])+abs(p[1]-C[1]) for p in ps)>R*1.6: continue
    xs=[p[0] for p in ps]; zs=[p[1] for p in ps]
    if 'highway' in tg:
        ax.plot(xs,zs,'-',color='gray' if tg['highway']!='footway' else 'orange',lw=1)
        ax.text(xs[len(xs)//2],zs[len(zs)//2],tg.get('name',tg['highway'])[:14],fontsize=6,color='gray',clip_on=True)
    elif 'building' in tg or tg.get('amenity')=='place_of_worship':
        col='red' if tg.get('amenity')=='place_of_worship' else ('purple' if tg.get('layer')=='-1' else 'k')
        ax.plot(xs,zs,'-',color=col,lw=1.5 if col!='k' else .7)
        if col=='red':
            for i,(x,z) in enumerate(ps): ax.text(x,z,str(i),fontsize=6,color='red',clip_on=True)
    elif tg.get('leisure') or tg.get('landuse') or tg.get('amenity'):
        ax.plot(xs,zs,'--',color='green',lw=.8); ax.text(xs[0],zs[0],(tg.get('leisure') or tg.get('landuse') or tg.get('amenity'))[:12],fontsize=6,color='green',clip_on=True)
    elif 'barrier' in tg:
        ax.plot(xs,zs,':',color='brown',lw=1)
for n in r.iter('node'):
    tg={t.get('k'):t.get('v') for t in n.findall('tag')}
    if not tg: continue
    x,z=xy(float(n.get('lat')),float(n.get('lon')))
    if abs(x-C[0])<R and abs(z-C[1])<R:
        lab=tg.get('name') or tg.get('amenity') or tg.get('highway') or tg.get('natural') or tg.get('historic') or tg.get('barrier') or tg.get('leisure') or ''
        if lab: ax.plot(x,z,'b.',ms=3); ax.text(x,z,lab[:14],fontsize=5,color='b',clip_on=True)
M=json.load(open(ROOT+'/gk3/kifisia_map.json'))
for k in ('street_trees','garden_trees'):
    for t in M.get(k,[]):
        x,z=t[0]/10 if abs(t[0])>2000 else t[0], t[1]/10 if abs(t[1])>2000 else t[1]
for k in ('lamps','bollards'):
    pass
ax.set_xlim(C[0]-R,C[0]+R); ax.set_ylim(C[1]+R,C[1]-R); ax.set_aspect('equal'); ax.grid(True,lw=.3)
plt.savefig(OUT,dpi=110,bbox_inches='tight')
# (appended) playable/focus boundary overlay when argv[4]=='wide'
