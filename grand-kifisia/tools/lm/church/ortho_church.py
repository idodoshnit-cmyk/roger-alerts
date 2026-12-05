# lm-church: one Hellenic Cadastre open orthophoto WMS request for the church site (REFERENCE ONLY, never shipped) + OSM footprints drawn over it.
import urllib.request, json, sys, os
from PIL import Image, ImageDraw
X0,Z0,X1,Z1,MPP=-80.0,250.0,10.0,340.0,0.1
KX,KZ,LON0,LAT0=87716.0,110998.0,23.8125,38.0727
W,H=int((X1-X0)/MPP),int((Z1-Z0)/MPP)
bb=(LON0+X0/KX, LAT0-Z1/KZ, LON0+X1/KX, LAT0-Z0/KZ)
url='https://gis.ktimanet.gr/wms/wmsopen/wmsserver.aspx?SERVICE=WMS&VERSION=1.1.0&REQUEST=GetMap&LAYERS=BASEMAP&STYLES=&SRS=EPSG:4326&BBOX=%.7f,%.7f,%.7f,%.7f&WIDTH=%d&HEIGHT=%d&FORMAT=image/jpeg'%(bb+(W,H))
out=sys.argv[1]
if not os.path.exists(out+'_raw.jpg'):
    d=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'GrandKifisiaResearchBot/1.0 (non-commercial offline game research; python urllib)'}),timeout=180).read()
    open(out+'_raw.jpg','wb').write(d)
im=Image.open(out+'_raw.jpg').convert('RGB'); print(im.size)
dr=ImageDraw.Draw(im)
M=json.load(open(sys.argv[2]))
P=lambda x,z:((x-X0)/MPP,(z-Z0)/MPP)
for b in M['buildings']:
    c=b[10]; ps=[(c[i]/10,c[i+1]/10) for i in range(0,len(c)-1,2)]
    if any(X0<x<X1 and Z0<z<Z1 for x,z in ps):
        dr.line([P(*p) for p in ps+[ps[0]]],fill=(255,60,60),width=1)
for x in range(int(X0),int(X1)+1,10): dr.line([P(x,Z0),P(x,Z1)],fill=(80,80,255),width=1); dr.text(P(x+0.3,Z0+0.5),str(x),fill=(255,255,0))
for z in range(int(Z0),int(Z1)+1,10): dr.line([P(X0,z),P(X1,z)],fill=(80,80,255),width=1); dr.text(P(X0+0.3,z+0.3),str(z),fill=(255,255,0))
im.save(out+'_ov.jpg',quality=90)
