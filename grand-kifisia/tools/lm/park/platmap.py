# context map of OSM around Platanos square (world frame, north up)
import xml.etree.ElementTree as ET,sys
from PIL import Image,ImageDraw
R=sys.argv[1];out=sys.argv[2];X0,Z0,X1,Z1=[float(v) for v in sys.argv[3:7]];P=float(sys.argv[7])
t=ET.parse(R+'/kif.osm').getroot();N={};NT={}
for n in t.iter('node'):
    N[n.get('id')]=((float(n.get('lon'))-23.8125)*87716,-(float(n.get('lat'))-38.0727)*110998)
    tg={x.get('k'):x.get('v') for x in n.findall('tag')}
    if tg:NT[n.get('id')]=tg
W,H=int((X1-X0)*P),int((Z1-Z0)*P);im=Image.new('RGB',(W,H),(255,255,255));d=ImageDraw.Draw(im)
T=lambda p:((p[0]-X0)*P,(p[1]-Z0)*P)
for g in range(int(X0//10*10),int(X1)+1,10):d.line([T((g,Z0)),T((g,Z1))],fill=(235,235,235) if g%50 else (200,200,200))
for g in range(int(Z0//10*10),int(Z1)+1,10):d.line([T((X0,g)),T((X1,g))],fill=(235,235,235) if g%50 else (200,200,200))
for w in t.iter('way'):
    tg={x.get('k'):x.get('v') for x in w.findall('tag')};ps=[N[r.get('ref')] for r in w.findall('nd') if r.get('ref') in N]
    if not ps or not any(X0<x<X1 and Z0<z<Z1 for x,z in ps):continue
    pts=[T(p) for p in ps]
    if 'building' in tg:d.polygon(pts,fill=(225,215,200),outline=(150,120,100))
    elif tg.get('landuse')=='grass' or tg.get('leisure')=='park':d.polygon(pts,fill=(190,230,180),outline=(60,150,60))
    elif 'highway' in tg:
        c={'footway':(200,100,100),'pedestrian':(200,150,150),'steps':(255,0,0)}.get(tg['highway'],(80,80,200));d.line(pts,fill=c,width=2)
        m=pts[len(pts)//2];d.text(m,(tg.get('name','')[:18]+' '+tg['highway'][:4]),fill=c)
    elif tg:d.line(pts,fill=(120,120,120),width=1);d.text(pts[0],str(list(tg.items())[0])[:25],fill=(100,100,100))
for i,tg in NT.items():
    x,z=N[i]
    if X0<x<X1 and Z0<z<Z1 and not tg.get('highway')=='crossing':
        p=T((x,z));d.ellipse([p[0]-3,p[1]-3,p[0]+3,p[1]+3],fill=(255,0,255));d.text((p[0]+4,p[1]),str({k:v for k,v in tg.items() if k in('natural','amenity','highway','shop','name','leisure','tourism','historic')})[:30],fill=(160,0,160))
for g in range(int(X0//50*50),int(X1)+1,50):d.text(T((g,Z0+1)),str(g),fill=(0,0,0))
for g in range(int(Z0//50*50),int(Z1)+1,50):d.text(T((X0+1,g)),str(g),fill=(0,0,0))
im.save(out)
