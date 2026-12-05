"""lm-agora: fetch the 2 Cadastre orthophoto WMS tiles covering the Agora (x 200-400, z -200..200) into work/research-arch/ortho (reference only)."""
import os,sys,time,urllib.request
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','arch'))
import ortho
for i,j in [(1,-1),(1,0)]:
    fn=os.path.join(ortho.OD,'t_%d_%d.jpg'%(i,j))
    if os.path.exists(fn) and os.path.getsize(fn)>20000: print('have',fn);continue
    bb=ortho.bbox_ll(i*ortho.TILE,j*ortho.TILE,(i+1)*ortho.TILE,(j+1)*ortho.TILE)
    url=ortho.WMS+'?SERVICE=WMS&VERSION=1.1.0&REQUEST=GetMap&LAYERS=BASEMAP&STYLES=&SRS=EPSG:4326&BBOX=%.7f,%.7f,%.7f,%.7f&WIDTH=%d&HEIGHT=%d&FORMAT=image/jpeg'%(bb+(ortho.PX,ortho.PX))
    for a in range(3):
        try:
            time.sleep(5);d=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':ortho.UA}),timeout=120).read()
            if len(d)<20000: raise Exception('small %d'%len(d))
            open(fn,'wb').write(d);print('got',fn,len(d));break
        except Exception as e: print('err',e);time.sleep(20)
